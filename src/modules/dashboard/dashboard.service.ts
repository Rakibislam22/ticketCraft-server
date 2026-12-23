import mongoose from 'mongoose';
import { EventModel } from '../../models/event.model.ts';
import { OrderModel, type OrderStatus } from '../../models/order.model.ts';
import { UserModel, type UserRole } from '../../models/user.model.ts';

function buildLast14Days(): string[] {
  const days: string[] = [];
  const today = new Date();
  for (let i = 13; i >= 0; i -= 1) {
    const d = new Date(
      Date.UTC(
        today.getUTCFullYear(),
        today.getUTCMonth(),
        today.getUTCDate() - i,
      ),
    );
    days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

async function getAttendeeStats(userId: string) {
  const now = new Date();
  const [ordersCount, paidOrders, recentOrders] = await Promise.all([
    OrderModel.countDocuments({ userId }),
    OrderModel.find({ userId, status: 'paid' })
      .populate('eventId', 'startsAt')
      .lean(),
    OrderModel.find({ userId })
      .populate('eventId', 'title startsAt venue city imageUrl')
      .sort({ createdAt: -1 })
      .limit(5),
  ]);

  let ticketsBought = 0;
  let spentMinor = 0;
  const upcomingEventIds = new Set<string>();

  for (const order of paidOrders) {
    ticketsBought += order.quantity;
    spentMinor += order.totalMinor;
    const ev = order.eventId as unknown as {
      _id?: unknown;
      startsAt?: Date;
    } | null;
    if (ev?.startsAt && new Date(ev.startsAt) > now) {
      upcomingEventIds.add(String(ev._id));
    }
  }

  return {
    role: 'attendee' as const,
    totals: {
      orders: ordersCount,
      paidOrders: paidOrders.length,
      ticketsBought,
      spentMinor,
      upcomingEvents: upcomingEventIds.size,
    },
    recentOrders: recentOrders.map((o) => {
      const json = o.toJSON() as unknown as Record<string, unknown>;
      delete json.user;
      delete json.stripeSessionId;
      if (o.status !== 'pending') delete json.checkoutUrl;
      return json;
    }),
  };
}

async function getOrganizerStats(organizerId: string) {
  const events = await EventModel.find({ organizerId }).lean();
  const eventIds = events.map((e) => e._id);
  const days = buildLast14Days();
  const startWindow = new Date(`${days[0]}T00:00:00.000Z`);

  const paidOrders = await OrderModel.find({
    eventId: { $in: eventIds },
    status: 'paid',
  }).lean();

  let ticketsSold = 0;
  let revenueMinor = 0;
  const eventTotals = new Map<
    string,
    { ticketsSold: number; revenueMinor: number }
  >();
  const dayTotals = new Map<
    string,
    { ticketsSold: number; revenueMinor: number }
  >();

  for (const order of paidOrders) {
    ticketsSold += order.quantity;
    revenueMinor += order.totalMinor;

    const evId = String(order.eventId);
    const prevEv = eventTotals.get(evId) ?? { ticketsSold: 0, revenueMinor: 0 };
    eventTotals.set(evId, {
      ticketsSold: prevEv.ticketsSold + order.quantity,
      revenueMinor: prevEv.revenueMinor + order.totalMinor,
    });

    if (order.paidAt && order.paidAt >= startWindow) {
      const dayKey = new Date(order.paidAt).toISOString().slice(0, 10);
      const prevDay = dayTotals.get(dayKey) ?? {
        ticketsSold: 0,
        revenueMinor: 0,
      };
      dayTotals.set(dayKey, {
        ticketsSold: prevDay.ticketsSold + order.quantity,
        revenueMinor: prevDay.revenueMinor + order.totalMinor,
      });
    }
  }

  return {
    role: 'organizer' as const,
    totals: {
      events: events.length,
      pendingEvents: events.filter((e) => e.status === 'pending').length,
      approvedEvents: events.filter((e) => e.status === 'approved').length,
      ticketsSold,
      revenueMinor,
      seatsLeft: events
        .filter((e) => e.status === 'approved')
        .reduce((sum, e) => sum + e.availableSeats, 0),
    },
    salesByEvent: events.map((e) => {
      const stats = eventTotals.get(String(e._id)) ?? {
        ticketsSold: 0,
        revenueMinor: 0,
      };
      return {
        eventId: String(e._id),
        title: e.title,
        ticketsSold: stats.ticketsSold,
        revenueMinor: stats.revenueMinor,
      };
    }),
    salesByDay: days.map((date) => ({
      date,
      ticketsSold: dayTotals.get(date)?.ticketsSold ?? 0,
      revenueMinor: dayTotals.get(date)?.revenueMinor ?? 0,
    })),
  };
}

async function getAdminStats() {
  const days = buildLast14Days();
  const startWindow = new Date(`${days[0]}T00:00:00.000Z`);

  const [
    usersCount,
    attendeesCount,
    organizersCount,
    adminsCount,
    blockedUsersCount,
    eventsCount,
    pendingEventsCount,
    ordersByStatusAgg,
    paidRevenueAgg,
    revenueByDayAgg,
  ] = await Promise.all([
    UserModel.countDocuments(),
    UserModel.countDocuments({ role: 'attendee' }),
    UserModel.countDocuments({ role: 'organizer' }),
    UserModel.countDocuments({ role: 'admin' }),
    UserModel.countDocuments({ status: 'blocked' }),
    EventModel.countDocuments(),
    EventModel.countDocuments({ status: 'pending' }),
    OrderModel.aggregate<{ _id: OrderStatus; count: number }>([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    OrderModel.aggregate<{ _id: null; count: number; revenueMinor: number }>([
      { $match: { status: 'paid' } },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          revenueMinor: { $sum: '$totalMinor' },
        },
      },
    ]),
    OrderModel.aggregate<{ _id: string; revenueMinor: number }>([
      { $match: { status: 'paid', paidAt: { $gte: startWindow } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$paidAt' } },
          revenueMinor: { $sum: '$totalMinor' },
        },
      },
    ]),
  ]);

  const statusMap = new Map<OrderStatus, number>();
  let totalOrders = 0;
  for (const row of ordersByStatusAgg) {
    statusMap.set(row._id, row.count);
    totalOrders += row.count;
  }

  const dayMap = new Map<string, number>();
  for (const row of revenueByDayAgg) {
    dayMap.set(row._id, row.revenueMinor);
  }

  const statuses: OrderStatus[] = ['pending', 'paid', 'cancelled', 'expired'];

  return {
    role: 'admin' as const,
    totals: {
      users: usersCount,
      attendees: attendeesCount,
      organizers: organizersCount,
      admins: adminsCount,
      blockedUsers: blockedUsersCount,
      events: eventsCount,
      pendingEvents: pendingEventsCount,
      orders: totalOrders,
      paidOrders: paidRevenueAgg[0]?.count ?? 0,
      revenueMinor: paidRevenueAgg[0]?.revenueMinor ?? 0,
    },
    ordersByStatus: statuses.map((status) => ({
      status,
      count: statusMap.get(status) ?? 0,
    })),
    revenueByDay: days.map((date) => ({
      date,
      revenueMinor: dayMap.get(date) ?? 0,
    })),
  };
}

export async function getDashboardStats(userId: string, role: UserRole) {
  if (!mongoose.isValidObjectId(userId)) {
    return getAttendeeStats(userId);
  }
  switch (role) {
    case 'admin':
      return getAdminStats();
    case 'organizer':
      return getOrganizerStats(userId);
    case 'attendee':
    default:
      return getAttendeeStats(userId);
  }
}
