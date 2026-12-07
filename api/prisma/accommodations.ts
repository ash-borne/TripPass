import { AccommodationType } from '../src/generated/prisma/client';

const { HOTEL, GUESTHOUSE, APARTMENT } = AccommodationType;

// Fictional places to stay near the seeded event venues.
// Rooms: [name, capacity, price per night in KES]
export const accommodations: {
  name: string;
  type: AccommodationType;
  description: string;
  city: string;
  address: string;
  latitude: number;
  longitude: number;
  rating: number;
  rooms: [string, number, number][];
}[] = [
  // ---- Nairobi ----
  {
    name: 'Jacaranda City Hotel',
    type: HOTEL,
    description: 'Business hotel in the CBD, walking distance to KICC.',
    city: 'Nairobi',
    address: 'Kenyatta Avenue, CBD',
    latitude: -1.286,
    longitude: 36.82,
    rating: 4.3,
    rooms: [
      ['Single', 1, 7000],
      ['Standard Double', 2, 9500],
      ['Family Suite', 4, 18000],
    ],
  },
  {
    name: "Lang'ata Garden Guesthouse",
    type: GUESTHOUSE,
    description:
      'Quiet family-run guesthouse with a big garden and breakfast included.',
    city: 'Nairobi',
    address: "Lang'ata Road",
    latitude: -1.33,
    longitude: 36.79,
    rating: 4.5,
    rooms: [
      ['Single', 1, 3800],
      ['Twin', 2, 5200],
    ],
  },
  {
    name: 'Westlands Loft Apartments',
    type: APARTMENT,
    description:
      'Serviced apartments with kitchens, close to restaurants and nightlife.',
    city: 'Nairobi',
    address: 'Woodvale Grove, Westlands',
    latitude: -1.265,
    longitude: 36.805,
    rating: 4.1,
    rooms: [
      ['One-bedroom', 2, 7800],
      ['Two-bedroom', 4, 12500],
    ],
  },
  {
    name: 'Thika Road Stopover Inn',
    type: HOTEL,
    description: 'Simple, clean rooms next to the Kasarani stadium.',
    city: 'Nairobi',
    address: 'Thika Superhighway, Kasarani',
    latitude: -1.219,
    longitude: 36.887,
    rating: 3.8,
    rooms: [
      ['Double', 2, 4500],
      ['Triple', 3, 6200],
    ],
  },
  {
    name: 'Karen Acacia Cottages',
    type: GUESTHOUSE,
    description:
      'Stone cottages among acacia trees, a short drive from the city.',
    city: 'Nairobi',
    address: 'Karen Road, Karen',
    latitude: -1.32,
    longitude: 36.71,
    rating: 4.7,
    rooms: [
      ['Garden Double', 2, 8500],
      ['Family Cottage', 4, 14000],
    ],
  },
  {
    name: 'Upper Hill Business Suites',
    type: HOTEL,
    description: 'Modern suites with fast Wi-Fi and a rooftop restaurant.',
    city: 'Nairobi',
    address: 'Hospital Road, Upper Hill',
    latitude: -1.299,
    longitude: 36.815,
    rating: 4.0,
    rooms: [['Executive Double', 2, 11000]],
  },
  // ---- Mombasa ----
  {
    name: 'Old Town Coral House',
    type: GUESTHOUSE,
    description:
      'Restored Swahili house in the old town, steps from Fort Jesus.',
    city: 'Mombasa',
    address: 'Ndia Kuu Road, Old Town',
    latitude: -4.061,
    longitude: 39.678,
    rating: 4.6,
    rooms: [
      ['Double', 2, 6500],
      ['Family Room', 4, 11000],
    ],
  },
  {
    name: 'Nyali Beachfront Resort',
    type: HOTEL,
    description: 'Beach resort with pools and sea-view rooms.',
    city: 'Mombasa',
    address: 'Mount Kenya Road, Nyali',
    latitude: -4.045,
    longitude: 39.71,
    rating: 4.4,
    rooms: [
      ['Sea-view Double', 2, 15000],
      ['Ocean Suite', 4, 26000],
    ],
  },
  {
    name: 'Tudor Creek Apartments',
    type: APARTMENT,
    description: 'Budget apartments overlooking Tudor Creek.',
    city: 'Mombasa',
    address: 'Tudor Road, Tudor',
    latitude: -4.05,
    longitude: 39.665,
    rating: 3.9,
    rooms: [
      ['Studio', 2, 4200],
      ['Two-bedroom', 4, 7500],
    ],
  },
  {
    name: 'Bamburi Budget Lodge',
    type: GUESTHOUSE,
    description: 'Basic rooms near Bamburi beach, popular with backpackers.',
    city: 'Mombasa',
    address: 'Malindi Road, Bamburi',
    latitude: -3.995,
    longitude: 39.725,
    rating: 3.6,
    rooms: [['Double', 2, 3200]],
  },
  // ---- Kisumu ----
  {
    name: 'Lakeview Sunset Hotel',
    type: HOTEL,
    description: 'Hotel on the lakeshore with sunset views over Lake Victoria.',
    city: 'Kisumu',
    address: 'Jomo Kenyatta Highway',
    latitude: -0.102,
    longitude: 34.75,
    rating: 4.2,
    rooms: [
      ['Standard Twin', 2, 6500],
      ['Lake-view Double', 2, 8200],
    ],
  },
  {
    name: 'Milimani Garden Homestay',
    type: GUESTHOUSE,
    description: 'Homestay in leafy Milimani with home-cooked fish dinners.',
    city: 'Kisumu',
    address: 'Aga Khan Road, Milimani',
    latitude: -0.105,
    longitude: 34.74,
    rating: 4.5,
    rooms: [
      ['Double', 2, 4000],
      ['Family Room', 4, 6800],
    ],
  },
  {
    name: 'Kisumu Central Apartments',
    type: APARTMENT,
    description: 'Self-catering flats in the town centre.',
    city: 'Kisumu',
    address: 'Oginga Odinga Street',
    latitude: -0.092,
    longitude: 34.765,
    rating: 3.9,
    rooms: [['One-bedroom', 2, 5000]],
  },
  // ---- Naivasha (Nakuru county) ----
  {
    name: "Lake Naivasha Fisherman's Camp",
    type: GUESTHOUSE,
    description: 'Bandas and camping under fig trees on the lakeshore.',
    city: 'Nakuru',
    address: 'Moi South Lake Road, Naivasha',
    latitude: -0.79,
    longitude: 36.37,
    rating: 4.3,
    rooms: [
      ['Banda', 2, 4500],
      ['Family Banda', 5, 9000],
    ],
  },
  {
    name: 'Naivasha Town Lodge',
    type: HOTEL,
    description: 'Practical lodge in Naivasha town, next to the service park.',
    city: 'Nakuru',
    address: 'Moi Avenue, Naivasha',
    latitude: -0.717,
    longitude: 36.432,
    rating: 3.7,
    rooms: [
      ['Double', 2, 3800],
      ['Triple', 3, 5200],
    ],
  },
  {
    name: 'Crescent Island Villas',
    type: APARTMENT,
    description: 'Luxury lakeside villas with private gardens.',
    city: 'Nakuru',
    address: 'Moi South Lake Road, Naivasha',
    latitude: -0.76,
    longitude: 36.41,
    rating: 4.8,
    rooms: [
      ['Garden Suite', 2, 16000],
      ['Lake Villa', 6, 32000],
    ],
  },
];
