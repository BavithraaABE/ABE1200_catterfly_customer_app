// LOCATION: src/lib/exportMyData.ts   (NEW file)
// Builds a readable text copy of everything the app holds about the customer.
import type { Address, Measurement, Order, User } from '../types';
import type { Booking } from '../contexts/MeasurementContext';
import { fieldsByGarment, legacyFields } from '../data/measurementFields';

interface Input {
  user: User;
  addresses: Address[];
  measurements: Measurement[];
  bookings: Booking[];
  orders: Order[];
}

const line = (label: string, value?: string | number | null) => `${label}: ${value === undefined || value === null || value === '' ? '-' : value}`;

function measurementLines(m: Measurement): string[] {
  const defs = m.garment ? fieldsByGarment[m.garment] : legacyFields;
  const used = new Set<string>();
  const out: string[] = [];
  defs.forEach((d) => {
    const v = m.values?.[d.key];
    if (v !== undefined && v !== 0) {
      out.push(`    - ${d.shortLabel}: ${v} ${d.unit}`);
      used.add(d.key);
    }
  });
  // any saved value that is not in the field list (older / custom entries)
  Object.entries(m.values ?? {}).forEach(([k, v]) => {
    if (!used.has(k) && v) out.push(`    - ${k}: ${v}`);
  });
  return out.length ? out : ['    - (no values saved)'];
}

export function buildMyDataText({ user, addresses, measurements, bookings, orders }: Input): string {
  const L: string[] = [];
  L.push('CATTERFLY - MY DATA');
  L.push(`Generated on: ${new Date().toLocaleString('en-IN')}`);
  L.push('');

  L.push('PROFILE');
  L.push(line('Name', user.name));
  L.push(line('Phone', user.phone));
  L.push(line('Email', user.email));
  L.push(line('Membership', user.membership));
  L.push(line('Referral code', user.referralCode));
  L.push('');

  L.push(`ADDRESSES (${addresses.length})`);
  addresses.forEach((a) => L.push(`  * ${a.label}${a.isDefault ? ' (default)' : ''}: ${a.line1}, ${a.city} - ${a.pincode}`));
  if (!addresses.length) L.push('  (none)');
  L.push('');

  L.push(`MEASUREMENTS (${measurements.length})`);
  measurements.forEach((m) => {
    L.push(`  * ${m.name}${m.garment ? ` [${m.garment}]` : ''} - updated ${m.updatedOn}`);
    L.push(...measurementLines(m));
  });
  if (!measurements.length) L.push('  (none)');
  L.push('');

  L.push(`APPOINTMENTS (${bookings.length})`);
  bookings.forEach((b) => {
    L.push(`  * ${b.mode === 'video' ? 'Video call' : 'Doorstep measurement'} - ${b.date}, ${b.timeSlot}`);
    if (b.clientName) L.push(`    Name: ${b.clientName}`);
    if (b.contactNumber) L.push(`    Contact: ${b.contactNumber}`);
    if (b.address) L.push(`    Address: ${b.address}`);
  });
  if (!bookings.length) L.push('  (none)');
  L.push('');

  L.push(`ORDERS (${orders.length})`);
  orders.forEach((o) => {
    L.push(`  * #${o.id} - ${o.designName} (${o.category})`);
    L.push(`    Amount: Rs. ${o.amount.toLocaleString('en-IN')} | Payment: ${o.paymentStatus === 'pending' ? 'Pending' : 'Paid'}${o.paymentMethod ? ` via ${o.paymentMethod}` : ''}`);
    L.push(`    Status: ${o.stage} | Placed on: ${o.placedOn}`);
    o.details?.forEach((d) => L.push(`    ${d.label}: ${d.value}`));
  });
  if (!orders.length) L.push('  (none)');
  L.push('');
  L.push('Questions? Call +91 74491 91199 or write to catterfly.ai@gmail.com');

  return L.join('\n');
}