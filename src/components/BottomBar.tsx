/**
 * The one action at the foot of a phone screen. On a place the tabs lead to,
 * it rides just above the tab bar (whose height MobileTabBar publishes as
 * --tab-bar). On a task of its own (adding, changing or updating a figure,
 * noting a gift) the tabs step aside and it sits at the very bottom, inside
 * the form it sends. From a tablet up there is room for the action in the
 * page: over the tabs the bar is not shown (the page draws its action in its
 * header), and on a task it becomes an ordinary row at the end of the form.
 */
export default function BottomBar({
  children,
  over = "page",
  className = "",
}: {
  children: React.ReactNode;
  over?: "tabs" | "page";
  className?: string;
}) {
  if (over === "tabs") {
    return (
      <div
        className={"bottom-bar -mx-gutter mt-10 pb-3 md:hidden " + className}
        style={{ bottom: "var(--tab-bar, calc(61px + env(safe-area-inset-bottom)))" }}
      >
        {children}
      </div>
    );
  }
  return (
    <div
      className={
        "bottom-bar -mx-gutter mt-8 md:static md:z-auto md:mx-0 md:border-0 md:bg-transparent md:px-0 md:pb-0 md:pt-0 md:shadow-none " +
        className
      }
    >
      {children}
    </div>
  );
}
