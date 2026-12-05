import type { SessionView } from '@lightsync/contracts';

const yesNo = (value: boolean | null) => (value === null ? '' : value ? 'так' : 'ні');

function cell(value: unknown): string {
  const text = value === null || value === undefined ? '' : String(value);
  return /[";\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Semicolon-separated CSV with BOM: opens correctly in Excel with Ukrainian regional settings. */
export function sessionsToCsv(sessions: SessionView[]): string {
  const header = [
    'Учасник',
    'Сценарій',
    'Пристрій',
    'Статус',
    'Виключено',
    'Створено',
    'Налаштування, с',
    'До сигналу, с',
    'До плану, с',
    'Усього, с',
    'Пошуків адреси',
    'Відкрито конфліктів',
    'Відмічено дій',
    'Назвав пару',
    'Назвав час',
    'Назвав дію',
    'Потрібна підказка',
    'Успіх',
    'Цитата',
    'Юзабіліті',
    'Нотатки',
    'Учасник: яка пара',
    'Учасник: час відключення',
    'Учасник: що зробить',
    'Учасник: труднощі',
    'Учасник: корисність 1-5',
  ];
  const rows = sessions.map((s) => [
    s.participant,
    s.scenario,
    s.device,
    s.status,
    s.excluded ? 'так' : 'ні',
    s.createdAt,
    s.metrics.timeToSetupSec,
    s.metrics.timeToSignalSec,
    s.metrics.timeToPlanSec,
    s.metrics.totalSec,
    s.metrics.addressSearches,
    s.metrics.conflictsOpened,
    s.metrics.actionsChecked,
    yesNo(s.observation.identifiedClass),
    yesNo(s.observation.identifiedTime),
    yesNo(s.observation.namedAction),
    yesNo(s.observation.neededHelp),
    yesNo(s.success),
    s.observation.quote,
    s.observation.usability,
    s.observation.notes,
    s.answers?.affectedClass ?? '',
    s.answers?.outageTime ?? '',
    s.answers?.action ?? '',
    s.answers?.difficulties ?? '',
    s.answers?.usefulness ?? '',
  ]);
  return '﻿' + [header, ...rows].map((row) => row.map(cell).join(';')).join('\r\n') + '\r\n';
}
