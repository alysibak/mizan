import type { Locale } from "@/i18n/config";
import { appFormats } from "@/i18n/app/formats";
import { messagesFor } from "@/i18n/messages";
import { readableDay } from "./dates";
import { comingZakatDay, zakatDayOf } from "./my-zakat";

/**
 * What an account page's zakat-day reminder needs, worked out on the server:
 * the day in the Islamic year to remind the phone on, when that next comes,
 * and the words.
 */
export function phoneReminder(dueDate: Date, today: Date, locale: Locale = "en") {
  const zakatDay = zakatDayOf(dueDate);
  return {
    zakatDay,
    next: readableDay(comingZakatDay(zakatDay, today), appFormats(locale).dates),
    locale,
    labels: messagesFor(locale).common.reminders,
  };
}
