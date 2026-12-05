/** A time range such as "10:00-14:00". */
const TIME_RANGE = /(\d{1,2}:\d{2}-\d{1,2}:\d{2})/;

/**
 * Renders text with every time range kept on one line: on a narrow phone screen
 * the browser would otherwise break "10:00-" and "14:00" onto different lines.
 */
export function NoBreakTimes({ text }: { text: string }) {
  return (
    <>
      {text.split(TIME_RANGE).map((part, i) =>
        i % 2 === 1 ? (
          <span key={i} className="whitespace-nowrap">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
  );
}
