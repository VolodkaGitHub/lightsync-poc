import type { PowerPoint } from '@lightsync/contracts';

/** Demo map of places with power in Lviv. Names and amenities are sample data for the POC. */
export const POWER_POINTS: PowerPoint[] = [
  { id: 'pt-sila-strumu', name: 'Коворкінг «Сила струму»', type: 'coworking', address: 'вул. Степана Бандери, 28', lat: 49.8362, lng: 24.0175, opens: '08:00', closes: '22:00', amenities: ['генератор', 'Wi-Fi', 'розетки на кожному місці'] },
  { id: 'pt-library', name: 'Бібліотека біля головного корпусу', type: 'library', address: 'вул. Професорська, 1', lat: 49.8355, lng: 24.0128, opens: '09:00', closes: '18:00', amenities: ['резервне живлення', 'Wi-Fi', 'тиша'] },
  { id: 'pt-generator-cafe', name: 'Кав\'ярня «Генератор»', type: 'cafe', address: 'вул. Городоцька, 120', lat: 49.837, lng: 23.978, opens: '08:00', closes: '21:00', amenities: ['генератор', 'Wi-Fi', 'кава'] },
  { id: 'pt-naukova', name: 'Пункт незламності на Науковій', type: 'invincibility', address: 'вул. Наукова, 12', lat: 49.811, lng: 24.012, opens: '00:00', closes: '24:00', amenities: ['зарядка', 'Starlink', 'тепло'] },
  { id: 'pt-faza', name: 'Коворкінг «Фаза»', type: 'coworking', address: 'просп. Червоної Калини, 58', lat: 49.791, lng: 24.059, opens: '09:00', closes: '21:00', amenities: ['генератор', 'Wi-Fi', 'переговорні'] },
  { id: 'pt-watt', name: 'Кав\'ярня «Ватт»', type: 'cafe', address: 'пл. Ринок, 10', lat: 49.8418, lng: 24.0316, opens: '08:00', closes: '22:00', amenities: ['генератор', 'Wi-Fi'] },
  { id: 'pt-shevchenka', name: 'Пункт незламності на Шевченка', type: 'invincibility', address: 'вул. Шевченка, 111', lat: 49.851, lng: 23.974, opens: '00:00', closes: '24:00', amenities: ['зарядка', 'Starlink', 'тепло'] },
  { id: 'pt-reserv', name: 'Коворкінг «Резерв»', type: 'coworking', address: 'вул. Личаківська, 45', lat: 49.839, lng: 24.048, opens: '08:00', closes: '20:00', amenities: ['генератор', 'Wi-Fi', 'кава'] },
  { id: 'pt-amper', name: 'Кав\'ярня «Ампер»', type: 'cafe', address: 'вул. Стрийська, 40', lat: 49.819, lng: 24.024, opens: '08:00', closes: '21:00', amenities: ['генератор', 'Wi-Fi'] },
  { id: 'pt-holosko', name: 'Пункт незламності на Голоску', type: 'invincibility', address: 'вул. Під Голоском, 15', lat: 49.867, lng: 24.002, opens: '00:00', closes: '24:00', amenities: ['зарядка', 'тепло'] },
  { id: 'pt-lampa', name: 'Коворкінг «Лампа»', type: 'coworking', address: 'просп. Чорновола, 47', lat: 49.853, lng: 24.026, opens: '09:00', closes: '22:00', amenities: ['генератор', 'Wi-Fi', 'Starlink'] },
  { id: 'pt-svichka', name: 'Кав\'ярня «Свічка»', type: 'cafe', address: 'вул. Кульпарківська, 93', lat: 49.815, lng: 23.996, opens: '08:00', closes: '21:00', amenities: ['генератор', 'Wi-Fi'] },
];
