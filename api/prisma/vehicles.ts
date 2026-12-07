import { VehicleCategory } from '../src/generated/prisma/client';

const { ECONOMY, SEDAN, SUV, VAN } = VehicleCategory;

// Sample rental cars in each event city. Prices in KES per day.
// driverPricePerDay null = self-drive only.
export const vehicles = [
  // Nairobi
  {
    name: 'Toyota Vitz',
    category: ECONOMY,
    seats: 4,
    city: 'Nairobi',
    pricePerDay: 3500,
    driverPricePerDay: null,
  },
  {
    name: 'Mazda Demio',
    category: ECONOMY,
    seats: 4,
    city: 'Nairobi',
    pricePerDay: 3800,
    driverPricePerDay: 2500,
  },
  {
    name: 'Toyota Axio',
    category: SEDAN,
    seats: 5,
    city: 'Nairobi',
    pricePerDay: 5000,
    driverPricePerDay: 3000,
  },
  {
    name: 'Toyota RAV4',
    category: SUV,
    seats: 5,
    city: 'Nairobi',
    pricePerDay: 8500,
    driverPricePerDay: 3500,
  },
  {
    name: 'Toyota Hiace',
    category: VAN,
    seats: 11,
    city: 'Nairobi',
    pricePerDay: 12000,
    driverPricePerDay: 4000,
  },
  // Mombasa
  {
    name: 'Suzuki Swift',
    category: ECONOMY,
    seats: 4,
    city: 'Mombasa',
    pricePerDay: 3600,
    driverPricePerDay: null,
  },
  {
    name: 'Nissan X-Trail',
    category: SUV,
    seats: 5,
    city: 'Mombasa',
    pricePerDay: 8000,
    driverPricePerDay: 3500,
  },
  {
    name: 'Nissan Caravan',
    category: VAN,
    seats: 12,
    city: 'Mombasa',
    pricePerDay: 11500,
    driverPricePerDay: 4000,
  },
  // Kisumu
  {
    name: 'Toyota Fielder',
    category: SEDAN,
    seats: 5,
    city: 'Kisumu',
    pricePerDay: 4500,
    driverPricePerDay: 2800,
  },
  {
    name: 'Subaru Forester',
    category: SUV,
    seats: 5,
    city: 'Kisumu',
    pricePerDay: 7500,
    driverPricePerDay: null,
  },
  // Nakuru (Naivasha)
  {
    name: 'Toyota Land Cruiser',
    category: SUV,
    seats: 7,
    city: 'Nakuru',
    pricePerDay: 15000,
    driverPricePerDay: 4000,
  },
  {
    name: 'Honda Fit',
    category: ECONOMY,
    seats: 4,
    city: 'Nakuru',
    pricePerDay: 3300,
    driverPricePerDay: null,
  },
];
