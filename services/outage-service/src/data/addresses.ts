import type { CityAddress } from '@lightsync/contracts';

/**
 * Demo address book for Lviv. Queues and coordinates are sample data for the POC,
 * not the real schedule of Lvivoblenergo.
 */
export const ADDRESSES: CityAddress[] = [
  {
    id: 'lpnu-main',
    city: 'Львів',
    street: 'вул. Степана Бандери',
    house: '12',
    label: 'вул. Степана Бандери, 12',
    district: 'Франківський',
    queue: '2.1',
    lat: 49.8357,
    lng: 24.0144,
    tags: ['campus'],
    note: 'Головний корпус НУ «Львівська політехніка»',
  },
  {
    id: 'lpnu-andreya-5',
    city: 'Львів',
    street: 'вул. Митрополита Андрея',
    house: '5',
    label: 'вул. Митрополита Андрея, 5',
    district: 'Франківський',
    queue: '2.2',
    lat: 49.836,
    lng: 24.0126,
    tags: ['campus'],
    note: 'Навчальний корпус НУ «Львівська політехніка»',
  },
  { id: 'naukova-7', city: 'Львів', street: 'вул. Наукова', house: '7', label: 'вул. Наукова, 7', district: 'Франківський', queue: '3.1', lat: 49.8123, lng: 24.0108, tags: ['home'] },
  { id: 'naukova-35', city: 'Львів', street: 'вул. Наукова', house: '35', label: 'вул. Наукова, 35', district: 'Франківський', queue: '3.2', lat: 49.8079, lng: 24.0061, tags: ['home'] },
  { id: 'shevchenka-120', city: 'Львів', street: 'вул. Шевченка', house: '120', label: 'вул. Шевченка, 120', district: 'Шевченківський', queue: '1.1', lat: 49.8512, lng: 23.9721, tags: ['home'] },
  { id: 'horodotska-135', city: 'Львів', street: 'вул. Городоцька', house: '135', label: 'вул. Городоцька, 135', district: 'Залізничний', queue: '1.2', lat: 49.8362, lng: 23.9763, tags: ['home'] },
  { id: 'stryiska-45', city: 'Львів', street: 'вул. Стрийська', house: '45', label: 'вул. Стрийська, 45', district: 'Франківський', queue: '4.1', lat: 49.8188, lng: 24.0262, tags: ['home'] },
  { id: 'sykhivska-20', city: 'Львів', street: 'вул. Сихівська', house: '20', label: 'вул. Сихівська, 20', district: 'Сихівський', queue: '4.2', lat: 49.7962, lng: 24.0538, tags: ['home'] },
  { id: 'chervonoi-kalyny-60', city: 'Львів', street: 'просп. Червоної Калини', house: '60', label: 'просп. Червоної Калини, 60', district: 'Сихівський', queue: '5.1', lat: 49.7905, lng: 24.0601, tags: ['home'] },
  { id: 'zelena-115', city: 'Львів', street: 'вул. Зелена', house: '115', label: 'вул. Зелена, 115', district: 'Личаківський', queue: '5.2', lat: 49.8191, lng: 24.0548, tags: ['home'] },
  { id: 'lychakivska-50', city: 'Львів', street: 'вул. Личаківська', house: '50', label: 'вул. Личаківська, 50', district: 'Личаківський', queue: '6.1', lat: 49.8391, lng: 24.0498, tags: ['home'] },
  { id: 'pasichna-62', city: 'Львів', street: 'вул. Пасічна', house: '62', label: 'вул. Пасічна, 62', district: 'Личаківський', queue: '6.2', lat: 49.8322, lng: 24.0771, tags: ['home'] },
  { id: 'chornovola-45', city: 'Львів', street: 'просп. Чорновола', house: '45', label: 'просп. Чорновола, 45', district: 'Шевченківський', queue: '1.1', lat: 49.8523, lng: 24.0251, tags: ['home'] },
  { id: 'lypynskoho-36', city: 'Львів', street: 'вул. Липинського', house: '36', label: 'вул. Липинського, 36', district: 'Шевченківський', queue: '2.2', lat: 49.8661, lng: 24.0449, tags: ['home'] },
  { id: 'khmelnytskoho-120', city: 'Львів', street: 'вул. Богдана Хмельницького', house: '120', label: 'вул. Богдана Хмельницького, 120', district: 'Шевченківський', queue: '3.2', lat: 49.8652, lng: 24.0303, tags: ['home'] },
  { id: 'kulparkivska-95', city: 'Львів', street: 'вул. Кульпарківська', house: '95', label: 'вул. Кульпарківська, 95', district: 'Франківський', queue: '4.1', lat: 49.8152, lng: 23.9952, tags: ['home'] },
  { id: 'v-velykoho-10', city: 'Львів', street: 'вул. Володимира Великого', house: '10', label: 'вул. Володимира Великого, 10', district: 'Франківський', queue: '5.1', lat: 49.8071, lng: 23.9901, tags: ['home'] },
  { id: 'kn-olhy-100', city: 'Львів', street: 'вул. Княгині Ольги', house: '100', label: 'вул. Княгині Ольги, 100', district: 'Франківський', queue: '6.1', lat: 49.8078, lng: 23.9851, tags: ['home'] },
  { id: 'pid-holoskom-9', city: 'Львів', street: 'вул. Під Голоском', house: '9', label: 'вул. Під Голоском, 9', district: 'Шевченківський', queue: '5.2', lat: 49.8681, lng: 24.0002, tags: ['home'] },
  { id: 'zamarstynivska-150', city: 'Львів', street: 'вул. Замарстинівська', house: '150', label: 'вул. Замарстинівська, 150', district: 'Шевченківський', queue: '6.2', lat: 49.8702, lng: 24.0201, tags: ['home'] },
  { id: 'heroiv-upa-73', city: 'Львів', street: 'вул. Героїв УПА', house: '73', label: 'вул. Героїв УПА, 73', district: 'Франківський', queue: '3.1', lat: 49.8291, lng: 23.9952, tags: ['home'] },
  { id: 'puliuia-30', city: 'Львів', street: 'вул. Пулюя', house: '30', label: 'вул. Пулюя, 30', district: 'Франківський', queue: '4.2', lat: 49.8171, lng: 23.9883, tags: ['home'] },
];

const STOP_WORDS = new Set(['вул', 'вулиця', 'просп', 'проспект', 'пл', 'площа', 'м', 'львів']);

/** Lower-case, drop apostrophes, punctuation and words like "вул." so "вул. Наукова, 7" matches "наукова 7". */
export function normalizeQuery(value: string): string {
  return value
    .toLowerCase()
    .replace(/[’ʼ'`]/g, '')
    .replace(/[.,;«»"]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 0 && !STOP_WORDS.has(token))
    .join(' ');
}
