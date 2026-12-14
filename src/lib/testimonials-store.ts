import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export interface TestimonialRecord {
  id: string;
  name: string;
  role: string;
  quote: string;
  rating: number;
  image: string;
  href: string;
  approved: boolean;
  createdAt: string;
  updatedAt: string;
}

const DATA_FILE = path.join(process.cwd(), 'data', 'testimonials.json');

const DEFAULT_TESTIMONIALS: Omit<TestimonialRecord, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'test-1',
    name: 'Aarav & Meera',
    role: 'Sheesh Mahal Theme',
    quote:
      'We customized our Sheesh Mahal invite in 10 minutes with our own song and photos. Every guest messaged us asking which studio designed it!',
    rating: 5,
    image: '/images/templates/sheesh-mahal-card.webp',
    href: '/templates/sheesh-mahal-mirror-palace-wedding',
    approved: true,
  },
  {
    id: 'test-2',
    name: 'Riya & Arjun',
    role: 'Royal Navy Theme',
    quote:
      'Shared our wedding invite across 4 countries. Everyone loved the royal doors animation and custom soundtrack!',
    rating: 5,
    image: '/images/templates/royal-navy-wedding-card.jpg',
    href: '/templates/the-royal-navy-wedding',
    approved: true,
  },
  {
    id: 'test-3',
    name: 'Kabir & Tara',
    role: 'Paper Palace Theme',
    quote:
      'Sharing one clean link saved us weeks of printing stress. The Hindi/English toggle was a huge hit with our grandparents.',
    rating: 5,
    image: '/images/templates/udaipur-palace-wedding-card.webp',
    href: '/templates/paper-palace-wedding',
    approved: true,
  },
  {
    id: 'test-4',
    name: 'Karthik & Meenakshi',
    role: 'Thirumanam Theme',
    quote:
      'The typography, music, and interactive RSVP made our South Indian wedding invite feel like a bespoke heirloom.',
    rating: 5,
    image: '/images/templates/thirumanam-temple-card.webp',
    href: '/templates/thirumanam-south-indian-temple-wedding',
    approved: true,
  },
  {
    id: 'test-5',
    name: 'Shreya & Jay',
    role: 'Jaipur Palace Theme',
    quote:
      'Our family WhatsApp group was flooded with compliments! The animated scenes felt like a mini wedding film.',
    rating: 5,
    image: '/images/templates/jaipur-royal-story-card.webp',
    href: '/templates/royal-jaipur-palace-story',
    approved: true,
  },
  {
    id: 'test-6',
    name: 'Faran & Shanaya',
    role: 'Mughal Archway Theme',
    quote:
      'The 3D wax-seal envelope opening felt so regal on every phone screen. Effortless to edit and share.',
    rating: 5,
    image: '/images/templates/mughal-archway-card.webp',
    href: '/templates/royal-mughal-archway-wedding',
    approved: true,
  },
  {
    id: 'test-7',
    name: 'Raghav & Ananya',
    role: 'Lakeside Terrace Theme',
    quote:
      'The watercolor palace art and music together created pure magic. Guests kept replaying it!',
    rating: 5,
    image: '/images/templates/lakeside-palace-card.webp',
    href: '/templates/royal-terrace-palace-wedding',
    approved: true,
  },
  {
    id: 'test-8',
    name: 'Rhea & Ananya',
    role: 'Botanical Birthday Theme',
    quote:
      'Surprised my sister on her 25th birthday—she literally cried happy tears when the music and photos popped up!',
    rating: 5,
    image: '/images/birthday/birthday-preview-card.webp',
    href: '/templates/interactive-birthday-celebration',
    approved: true,
  },
];

function ensureStore(): TestimonialRecord[] {
  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) {
    const now = new Date().toISOString();
    const seeded = DEFAULT_TESTIMONIALS.map((t) => ({
      ...t,
      createdAt: now,
      updatedAt: now,
    }));
    fs.writeFileSync(DATA_FILE, JSON.stringify(seeded, null, 2), 'utf8');
    return seeded;
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveAll(items: TestimonialRecord[]) {
  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(items, null, 2), 'utf8');
}

export function listAllTestimonials(): TestimonialRecord[] {
  return ensureStore();
}

export function listPublicTestimonials(): TestimonialRecord[] {
  return ensureStore().filter((t) => t.approved !== false);
}

export function createTestimonial(input: {
  name: string;
  role: string;
  quote: string;
  rating?: number;
  image?: string;
  href?: string;
  approved?: boolean;
}): TestimonialRecord {
  const items = ensureStore();
  const now = new Date().toISOString();
  const record: TestimonialRecord = {
    id: `test-${crypto.randomBytes(4).toString('hex')}`,
    name: input.name.trim().slice(0, 80),
    role: input.role.trim().slice(0, 80) || 'Verified Couple',
    quote: input.quote.trim().slice(0, 420),
    rating: Math.min(5, Math.max(1, Number(input.rating) || 5)),
    image: input.image?.trim() || '/images/templates/sheesh-mahal-card.webp',
    href: input.href?.trim() || '/templates',
    approved: input.approved !== undefined ? Boolean(input.approved) : true,
    createdAt: now,
    updatedAt: now,
  };
  items.unshift(record);
  saveAll(items);
  return record;
}

export function updateTestimonial(
  id: string,
  patch: Partial<Omit<TestimonialRecord, 'id' | 'createdAt'>>
): TestimonialRecord | null {
  const items = ensureStore();
  const idx = items.findIndex((t) => t.id === id);
  if (idx === -1) return null;
  const cur = items[idx];
  const updated: TestimonialRecord = {
    ...cur,
    name: patch.name !== undefined ? String(patch.name).trim().slice(0, 80) : cur.name,
    role: patch.role !== undefined ? String(patch.role).trim().slice(0, 80) : cur.role,
    quote: patch.quote !== undefined ? String(patch.quote).trim().slice(0, 420) : cur.quote,
    rating:
      patch.rating !== undefined
        ? Math.min(5, Math.max(1, Number(patch.rating) || 5))
        : cur.rating,
    image: patch.image !== undefined ? String(patch.image).trim() || cur.image : cur.image,
    href: patch.href !== undefined ? String(patch.href).trim() || cur.href : cur.href,
    approved: patch.approved !== undefined ? Boolean(patch.approved) : cur.approved,
    updatedAt: new Date().toISOString(),
  };
  items[idx] = updated;
  saveAll(items);
  return updated;
}

export function deleteTestimonial(id: string): boolean {
  const items = ensureStore();
  const next = items.filter((t) => t.id !== id);
  if (next.length === items.length) return false;
  saveAll(next);
  return true;
}
