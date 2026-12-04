import type { ResearchEventType } from "@lightsync/contracts";

export const EVENT_LABEL: Record<ResearchEventType, string> = {
  session_started: "Початок сесії",
  setup_started: "Відкрито налаштування",
  address_searched: "Пошук адреси",
  address_selected: "Вибір адреси",
  group_selected: "Вибір групи",
  setup_completed: "Налаштування завершено",
  signal_viewed: "Показано сигнал",
  day_changed: "Зміна дня",
  conflict_opened: "Відкрито конфлікт",
  plan_viewed: "Відкрито план дій",
  action_toggled: "Відмітка дії",
  point_opened: "Відкрито точку",
  message_copied: "Скопійовано повідомлення",
  task_finished: "Завдання завершено",
};

export const TASK_SCRIPT = {
  intro: "Дякую, що погодились допомогти. Ми перевіряємо ідею та зручність застосунку, а не ваші навички. Думайте вголос, підказувати я не буду.",
  scenario:
    "Уявіть: зараз неділя, вечір. Ви студент або студентка групи ПЗІП-11 і живете на вул. Шевченка, 120. Завтра понеділок, у вас пари, частина з них онлайн. Скористайтеся застосунком, щоб зрозуміти, чи все гаразд із завтрашнім навчальним днем.",
  questions: [
    "Чи зачепить щось ваші пари завтра? Яку саме пару?",
    "З котрої до котрої не буде світла?",
    "Що ви зробите і до котрої години?",
    "Що було незрозуміло або незручно?",
  ],
} as const;
