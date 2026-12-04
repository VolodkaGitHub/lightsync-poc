import type { ClassFormat, ClassKind, HHMM, StudyGroup } from '@lightsync/contracts';

/** Class times ("пари") of Lviv Polytechnic. */
export const PAIR_TIMES: Record<number, { start: HHMM; end: HHMM }> = {
  1: { start: '08:30', end: '09:50' },
  2: { start: '10:05', end: '11:25' },
  3: { start: '11:40', end: '13:00' },
  4: { start: '13:15', end: '14:35' },
  5: { start: '14:50', end: '16:10' },
  6: { start: '16:25', end: '17:45' },
  7: { start: '18:00', end: '19:20' },
  8: { start: '19:30', end: '20:50' },
};

export interface TimetableSlot {
  pair: number;
  title: string;
  kind: ClassKind;
  format: ClassFormat;
  room?: string;
}

export const GROUPS: StudyGroup[] = [
  {
    id: 'pzip-11',
    name: 'ПЗІП-11',
    university: 'НУ «Львівська політехніка»',
    campusAddressId: 'lpnu-main',
    campusLabel: 'Головний корпус, вул. Степана Бандери, 12',
  },
  {
    id: 'pz-22',
    name: 'ПЗ-22',
    university: 'НУ «Львівська політехніка»',
    campusAddressId: 'lpnu-andreya-5',
    campusLabel: 'Навчальний корпус, вул. Митрополита Андрея, 5',
  },
  {
    id: 'ki-31',
    name: 'КІ-31',
    university: 'НУ «Львівська політехніка»',
    campusAddressId: 'lpnu-main',
    campusLabel: 'Головний корпус, вул. Степана Бандери, 12',
  },
];

/** Sample weekly timetables (weekday 1 = Monday). Not the official schedule of the groups. */
export const TIMETABLES: Record<string, Record<number, TimetableSlot[]>> = {
  'pzip-11': {
    1: [
      { pair: 1, title: 'Архітектура програмного забезпечення', kind: 'lecture', format: 'online' },
      { pair: 2, title: 'Архітектура програмного забезпечення', kind: 'lab', format: 'online' },
      { pair: 4, title: 'Інновації та підприємництво в ІПЗ', kind: 'practice', format: 'offline', room: '211 ГК' },
    ],
    2: [
      { pair: 2, title: 'Хмарні технології', kind: 'lecture', format: 'online' },
      { pair: 3, title: 'Хмарні технології', kind: 'lab', format: 'online' },
      { pair: 4, title: 'Англійська мова (професійна)', kind: 'practice', format: 'online' },
    ],
    3: [
      { pair: 1, title: 'Якість і тестування ПЗ', kind: 'lecture', format: 'offline', room: '305 ГК' },
      { pair: 2, title: 'Якість і тестування ПЗ', kind: 'lab', format: 'offline', room: '412 ГК' },
      { pair: 3, title: 'Аналіз даних', kind: 'lecture', format: 'online' },
    ],
    4: [
      { pair: 2, title: 'Інновації та підприємництво в ІПЗ', kind: 'lecture', format: 'online' },
      { pair: 3, title: 'Аналіз даних', kind: 'lab', format: 'online' },
      { pair: 4, title: 'Модульна контрольна: Архітектура ПЗ', kind: 'test', format: 'online' },
    ],
    5: [
      { pair: 1, title: 'Проєктування інтерфейсів', kind: 'lecture', format: 'online' },
      { pair: 2, title: 'Проєктування інтерфейсів', kind: 'practice', format: 'offline', room: '118 ГК' },
    ],
  },
  'pz-22': {
    1: [
      { pair: 3, title: 'Бази даних', kind: 'lecture', format: 'online' },
      { pair: 4, title: 'Бази даних', kind: 'lab', format: 'offline', room: '214' },
    ],
    2: [
      { pair: 1, title: "Об'єктно-орієнтоване програмування", kind: 'lecture', format: 'online' },
      { pair: 2, title: "Об'єктно-орієнтоване програмування", kind: 'lab', format: 'online' },
    ],
    3: [{ pair: 2, title: 'Комп’ютерні мережі', kind: 'lecture', format: 'offline', room: '120' }],
    4: [
      { pair: 1, title: 'Теорія ймовірностей', kind: 'lecture', format: 'online' },
      { pair: 2, title: 'Теорія ймовірностей', kind: 'practice', format: 'online' },
    ],
    5: [{ pair: 3, title: 'Веб-технології', kind: 'lab', format: 'online' }],
  },
  'ki-31': {
    1: [{ pair: 2, title: 'Вбудовані системи', kind: 'lecture', format: 'online' }],
    2: [
      { pair: 3, title: 'Комп’ютерна графіка', kind: 'lab', format: 'offline', room: '410 ГК' },
      { pair: 4, title: 'Комп’ютерна графіка', kind: 'lecture', format: 'online' },
    ],
    3: [{ pair: 1, title: 'Системне програмування', kind: 'lecture', format: 'online' }],
    4: [{ pair: 2, title: 'Системне програмування', kind: 'lab', format: 'online' }],
    5: [{ pair: 2, title: 'Мікропроцесорні системи', kind: 'test', format: 'online' }],
  },
};
