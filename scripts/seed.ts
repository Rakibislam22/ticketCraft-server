import { env } from '../src/config/env.ts';
import { connectDb, disconnectDb } from '../src/db/connect.ts';
import { hashPassword } from '../src/lib/password.ts';
import { generateTicketCodes } from '../src/lib/tickets.ts';
import { EventModel } from '../src/models/event.model.ts';
import { OrderModel } from '../src/models/order.model.ts';
import { UserModel } from '../src/models/user.model.ts';

const DEMO_PASSWORD = 'Password123!';

async function seed(): Promise<void> {
  const hasForce = process.argv.includes('--force');
  if (env.NODE_ENV === 'production' && !hasForce) {
    console.error('Refusing to clear/seed in production without --force.');
    process.exit(1);
  }

  await connectDb();

  await Promise.all([
    OrderModel.deleteMany({}),
    EventModel.deleteMany({}),
    UserModel.deleteMany({}),
  ]);

  const passwordHash = await hashPassword(DEMO_PASSWORD);

  const [admin, org1, org2, att1, att2, att3] = await UserModel.create([
    {
      name: 'Farhana Rahman',
      email: 'admin@ticketcraft.demo',
      passwordHash,
      role: 'admin',
      status: 'active',
      authProvider: 'password',
    },
    {
      name: 'Dhaka JS Community',
      email: 'organizer1@ticketcraft.demo',
      passwordHash,
      role: 'organizer',
      status: 'active',
      authProvider: 'password',
    },
    {
      name: 'Port City Stage',
      email: 'organizer2@ticketcraft.demo',
      passwordHash,
      role: 'organizer',
      status: 'active',
      authProvider: 'password',
    },
    {
      name: 'Tasnim Karim',
      email: 'attendee1@ticketcraft.demo',
      passwordHash,
      role: 'attendee',
      status: 'active',
      authProvider: 'password',
    },
    {
      name: 'Nadia Islam',
      email: 'attendee2@ticketcraft.demo',
      passwordHash,
      role: 'attendee',
      status: 'active',
      authProvider: 'password',
    },
    {
      name: 'Rafiqul Hasan',
      email: 'attendee3@ticketcraft.demo',
      passwordHash,
      role: 'attendee',
      status: 'active',
      authProvider: 'password',
    },
  ]);

  const now = Date.now();
  const day = 86_400_000;

  const events = await EventModel.create([
    {
      title: 'Dhaka TypeScript & Web Engineering Meetup',
      description:
        'Evening talks on backend reliability, MongoDB atomic updates, and Next.js App Router. Doors open at 5:30 PM.',
      category: 'tech',
      venue: 'EMK Center, Dhanmondi',
      city: 'Dhaka',
      startsAt: new Date(now + 4 * day),
      imageUrl:
        'https://lh3.googleusercontent.com/aida/ALJJyrAsVRzgk96PuZArdCNVd7-yURtpc6J5jYXYiYQU2xvYuMdcoWxp4wMK-awglNISsirfrUwfKWVVavYhtpBFXztCuxrP4svNt1H2qN4F2nk4H-KHwyQ3EA41Y_IA5Q0nvJjeRd51cayOuJDbFhidgzT8xx0gCN28x0YWzgxRNvnXbmIiGYe7aa2_La8ZeuPUe6-7TJV_eL_Qvg6F2JxuABZ16mLJgjYuWeM8WRpvez8H49lVvbDuXDWFxQ',
      priceMinor: 0,
      currency: env.PAYMENT_CURRENCY,
      totalSeats: 120,
      availableSeats: 118,
      maxPerOrder: 4,
      status: 'approved',
      organizerId: org1.id,
    },
    {
      title: 'Chattogram Acoustic & Folk Night',
      description:
        'Live acoustic sets by independent bands from Chattogram. Seating is first-come within each zone.',
      category: 'music',
      venue: 'Theatre Institute, Nandankanan',
      city: 'Chattogram',
      startsAt: new Date(now + 6 * day),
      imageUrl:
        'https://lh3.googleusercontent.com/aida/ALJJyrALVDUlx1_pmAzcvjrx3UCR6P59xG4uQWvYhR3iw7LY_Nj9mvjGa1HT1nhaMp-1gry3c5VccfkKgY7ZWCI3uvOFoeKDMrmZYst3JlHkFfkp1qA0CLSL8jc4hX7_cSYqzS0etG0xkvsM-opbINEiIV90hJFMIotaUOWyJSTscY5GWZ1RAvu1f_8ocmU9g-r6vNjvj74FmHLXSjsDcZeoFcnbT6Hva2AHROGstL_z_yoIh3_inY0rHlO2mBOqzl8',
      priceMinor: 1200,
      currency: env.PAYMENT_CURRENCY,
      totalSeats: 200,
      availableSeats: 196,
      maxPerOrder: 6,
      status: 'approved',
      organizerId: org2.id,
    },
    {
      title: 'Sylhet Winter Food & Tea Tasting',
      description:
        'Local kitchens, single-estate tea stalls, and live cooking demonstrations across the afternoon.',
      category: 'food',
      venue: 'Shahid Minar Ground, Chowhatta',
      city: 'Sylhet',
      startsAt: new Date(now + 8 * day),
      imageUrl:
        'https://lh3.googleusercontent.com/aida/ALJJyrDIEnjJOw-q1LDV8LdRr_88QGCb1UxuNK65zDO-sjczc1o3cLuMG014t81G4wd3uqgSF_QnB7w5IyDaUr90amM1sI0L1BArrTJTXsmQ090wQdENUx90AHQVpuITJDyVrAwZLZds_lrL9sjVZpE12cLVE3EMcr02cqC90LxKkSg7xsErhGdbd1LlZhU6kMP7COl1j5LGsMK8kpiiX8-fC9pPvDOzY7CgnAgjs9bQXCX74q_jZZAq4sKo4upm',
      priceMinor: 800,
      currency: env.PAYMENT_CURRENCY,
      totalSeats: 250,
      availableSeats: 247,
      maxPerOrder: 6,
      status: 'approved',
      organizerId: org2.id,
    },
    {
      title: 'Rajshahi Winter Book Fair & Author Talk',
      description:
        'Panel discussion with translators and short-story writers, followed by an open Q&A session.',
      category: 'education',
      venue: 'Varendra Research Auditorium',
      city: 'Rajshahi',
      startsAt: new Date(now + 10 * day),
      imageUrl:
        'https://lh3.googleusercontent.com/aida/ALJJyrAUsD1vygRuBkESZ0wUdmQ0AWXbagAlSaAw9HkD2C4oGNaEpWe7B-xDPHoqEWLe97ySOqY9X9kcq7XbdX04_GNujFzTOPX06WnfJE12j2GQWFCLjMrMReMyl_3ZfVD6nF1TN4tsqitn9i4UrhOyugETXqjDEfRw3Oav6pk-TWAXpGBlavQ3S6Mo-q7LCOBsGN9oCOde_-s4gJnTtI12iUf_okdoR7IOK_bOd2bXw59wTO0lBmquu0IESluPudPK',
      priceMinor: 500,
      currency: env.PAYMENT_CURRENCY,
      totalSeats: 90,
      availableSeats: 90,
      maxPerOrder: 4,
      status: 'approved',
      organizerId: org1.id,
    },
    {
      title: 'Bangladesh Cricket Big Screen Fan Zone',
      description:
        'Outdoor stadium-screen viewing with commentary audio and reserved seating.',
      category: 'sports',
      venue: 'Hatirjheel Amphitheatre',
      city: 'Dhaka',
      startsAt: new Date(now + 12 * day),
      imageUrl:
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7e/Cricket_match_and_Marina_Bay_Sands_Hotel_in_Singapore.jpg/1280px-Cricket_match_and_Marina_Bay_Sands_Hotel_in_Singapore.jpg',
      priceMinor: 1000,
      currency: env.PAYMENT_CURRENCY,
      totalSeats: 300,
      availableSeats: 298,
      maxPerOrder: 6,
      status: 'approved',
      organizerId: org2.id,
    },
    {
      title: 'Accessible Web Forms & UI Systems Workshop',
      description:
        'Hands-on session covering keyboard navigation, form validation, and contrast checks.',
      category: 'art',
      venue: 'Banani Road 11 Studio',
      city: 'Dhaka',
      startsAt: new Date(now + 14 * day),
      imageUrl:
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d6/Graphasel_Design_Studio_02.jpg/1280px-Graphasel_Design_Studio_02.jpg',
      priceMinor: 1500,
      currency: env.PAYMENT_CURRENCY,
      totalSeats: 40,
      availableSeats: 40,
      maxPerOrder: 2,
      status: 'approved',
      organizerId: org1.id,
    },
    {
      title: 'Dhaka Founders & SaaS Finance Clinic',
      description:
        'Practical breakdown of unit economics, pricing tiers, and Stripe billing for early teams.',
      category: 'business',
      venue: 'GP House Auditorium, Bashundhara',
      city: 'Dhaka',
      startsAt: new Date(now + 16 * day),
      imageUrl:
        'https://upload.wikimedia.org/wikipedia/commons/b/be/Nick_Barua_at_Rwanda_Startup_Company_Pitch_Event_in_KOBE.jpg',
      priceMinor: 2000,
      currency: env.PAYMENT_CURRENCY,
      totalSeats: 80,
      availableSeats: 80,
      maxPerOrder: 3,
      status: 'approved',
      organizerId: org1.id,
    },
    {
      title: 'Khulna Photography Walk & Critique',
      description:
        'Morning riverside walk followed by a print review session at the local gallery.',
      category: 'art',
      venue: 'Shibbari Cultural Hall',
      city: 'Khulna',
      startsAt: new Date(now + 18 * day),
      imageUrl:
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3b/Shepherd_from_Rajasthan_03.jpg/1280px-Shepherd_from_Rajasthan_03.jpg',
      priceMinor: 600,
      currency: env.PAYMENT_CURRENCY,
      totalSeats: 35,
      availableSeats: 35,
      maxPerOrder: 2,
      status: 'approved',
      organizerId: org2.id,
    },
    {
      title: 'Chattogram Cloud & DevOps Bootcamp',
      description:
        'Introductory workshop on containers, CI pipelines, and zero-downtime deployments.',
      category: 'tech',
      venue: 'Agrabad IT Hub',
      city: 'Chattogram',
      startsAt: new Date(now + 20 * day),
      imageUrl:
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/98/WTS_HACKATHON_2024.jpg/1280px-WTS_HACKATHON_2024.jpg',
      priceMinor: 1800,
      currency: env.PAYMENT_CURRENCY,
      totalSeats: 60,
      availableSeats: 60,
      maxPerOrder: 4,
      status: 'pending',
      organizerId: org1.id,
    },
    {
      title: 'Dhaka Indie Film Screening',
      description:
        'Three short films by independent Bangladeshi directors with a director Q&A.',
      category: 'other',
      venue: 'Alliance Francaise, Dhanmondi',
      city: 'Dhaka',
      startsAt: new Date(now + 22 * day),
      imageUrl:
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/20/Tengis_Movie_Theater_-_Screen.jpg/1280px-Tengis_Movie_Theater_-_Screen.jpg',
      priceMinor: 700,
      currency: env.PAYMENT_CURRENCY,
      totalSeats: 70,
      availableSeats: 70,
      maxPerOrder: 4,
      status: 'pending',
      organizerId: org2.id,
    },
    {
      title: 'Unverified Rooftop DJ Night',
      description: 'Late night rooftop session with incomplete venue permit details.',
      category: 'music',
      venue: 'Gulshan Rooftop',
      city: 'Dhaka',
      startsAt: new Date(now + 25 * day),
      imageUrl:
        'https://upload.wikimedia.org/wikipedia/commons/0/01/Concert_of_classical_guitar_in_Ivry-sur-Seine.jpg',
      priceMinor: 2500,
      currency: env.PAYMENT_CURRENCY,
      totalSeats: 100,
      availableSeats: 100,
      maxPerOrder: 4,
      status: 'rejected',
      rejectionReason: 'Venue safety permit and exact street address are missing.',
      organizerId: org2.id,
    },
    {
      title: 'Dhaka Autumn Open Source Sprint',
      description:
        'Full-day collaborative coding sprint for TypeScript and Python contributors.',
      category: 'tech',
      venue: 'Karwan Bazar Co-Work',
      city: 'Dhaka',
      startsAt: new Date(now - 5 * day),
      imageUrl:
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/98/WTS_HACKATHON_2024.jpg/1280px-WTS_HACKATHON_2024.jpg',
      priceMinor: 500,
      currency: env.PAYMENT_CURRENCY,
      totalSeats: 50,
      availableSeats: 48,
      maxPerOrder: 2,
      status: 'completed',
      organizerId: org1.id,
    },
  ]);

  await OrderModel.create([
    {
      userId: att1.id,
      eventId: events[0].id,
      quantity: 2,
      unitPriceMinor: 0,
      totalMinor: 0,
      currency: env.PAYMENT_CURRENCY,
      status: 'paid',
      paymentStatus: 'paid',
      paidAt: new Date(now - 2 * day),
      ticketCodes: generateTicketCodes(2),
    },
    {
      userId: att1.id,
      eventId: events[1].id,
      quantity: 4,
      unitPriceMinor: 1200,
      totalMinor: 4800,
      currency: env.PAYMENT_CURRENCY,
      status: 'paid',
      paymentStatus: 'paid',
      paidAt: new Date(now - 1 * day),
      ticketCodes: generateTicketCodes(4),
      stripeSessionId: 'cs_seed_paid_1',
    },
    {
      userId: att2.id,
      eventId: events[2].id,
      quantity: 3,
      unitPriceMinor: 800,
      totalMinor: 2400,
      currency: env.PAYMENT_CURRENCY,
      status: 'paid',
      paymentStatus: 'paid',
      paidAt: new Date(now - 1 * day),
      ticketCodes: generateTicketCodes(3),
      stripeSessionId: 'cs_seed_paid_2',
    },
    {
      userId: att2.id,
      eventId: events[4].id,
      quantity: 2,
      unitPriceMinor: 1000,
      totalMinor: 2000,
      currency: env.PAYMENT_CURRENCY,
      status: 'paid',
      paymentStatus: 'paid',
      paidAt: new Date(now - 12 * 3600_000),
      ticketCodes: generateTicketCodes(2),
      stripeSessionId: 'cs_seed_paid_3',
    },
    {
      userId: att3.id,
      eventId: events[1].id,
      quantity: 1,
      unitPriceMinor: 1200,
      totalMinor: 1200,
      currency: env.PAYMENT_CURRENCY,
      status: 'cancelled',
      paymentStatus: 'unpaid',
      stripeSessionId: 'cs_seed_cancelled_1',
    },
    {
      userId: att3.id,
      eventId: events[3].id,
      quantity: 2,
      unitPriceMinor: 500,
      totalMinor: 1000,
      currency: env.PAYMENT_CURRENCY,
      status: 'expired',
      paymentStatus: 'unpaid',
      stripeSessionId: 'cs_seed_expired_1',
    },
    {
      userId: att1.id,
      eventId: events[11].id,
      quantity: 2,
      unitPriceMinor: 500,
      totalMinor: 1000,
      currency: env.PAYMENT_CURRENCY,
      status: 'paid',
      paymentStatus: 'paid',
      paidAt: new Date(now - 6 * day),
      ticketCodes: generateTicketCodes(2),
      stripeSessionId: 'cs_seed_paid_4',
    },
  ]);

  console.log('Seeded database with:');
  console.log(`- 6 users (admin: ${admin.email}, organizers: ${org1.email}, ${org2.email}, attendees: ${att1.email}, ${att2.email}, ${att3.email})`);
  console.log(`- Demo password for all seeded users: ${DEMO_PASSWORD}`);
  console.log(`- ${events.length} events (8 approved, 2 pending, 1 rejected, 1 completed)`);
  console.log('- 7 sample orders (paid, cancelled, expired)');
}

seed()
  .catch((err: unknown) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDb();
  });
