import { inject } from "@vercel/analytics";
import "./style.css";

inject();

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js");
}

const now = new Date();

let year = now.getFullYear();

const pagination = `
  <nav class="pagination">
    <button class="previous">&lt; Prev</button>
    <button class="next">Next &gt;</button>
  </nav>
`;

document.querySelector<HTMLDivElement>("#app")!.innerHTML = `
  <div>
    <header class="header">
      <h1 id="year" style = 'text-shadow: 2px 2px 2px rgba(0, 0, 0, 0.7);'></h1>
      ${pagination}
    </header>
    <div class="calendar" id="calender">
    </div>
    <footer class="footer">
      ${pagination}
    </footer>
  </div>
`;

function setup(calendar: HTMLElement) {
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];

  const month_containers = months.map((month, i) => {
    const element = document.createElement("div");

    const month_name = document.createElement("h2");
    month_name.innerHTML = month;
    month_name.className = "month-name";

    element.append(month_name);

    element.append(generate_month(element, i));

    return element;
  });

  calendar.replaceChildren(...month_containers);

  document.getElementById("year")!.innerHTML = year.toString();

  if (year !== now.getFullYear()) return;

  const today = document.getElementById(
    get_date_id(now.getMonth(), now.getDate()),
  );

  today!.classList.add("today");
}

function get_date_id(month_index: number, day: number) {
  return `${year}-${(month_index + 1).toString().padStart(2, "0")}-${day.toString().padStart(2, "0")}`;
}

function generate_month(container: HTMLElement, month_index: number) {
  const month = document.createElement("div");

  month.className = "month";

  ["s", "m", "t", "w", "t", "f", "s"].forEach((d) => {
    const day = document.createElement("span");

    day.className = "day";
    day.innerHTML = d;

    month.append(day);
  });

  const offset = new Date(year, month_index, 1).getDay();

  for (let x = 0; x < offset; x++) {
    const date = document.createElement("span");
    month.append(date);
  }

  const num_days = new Date(year, month_index + 1, 0).getDate();

  for (let x = 1; x <= num_days; x++) {
    const date = document.createElement("span");

    date.className = "date";
    date.innerHTML = x.toString().padStart(2, "0");
    date.id = get_date_id(month_index, x);

    month.append(date);
  }

  container.append(month);

  return month;
}

function setup_selection(calendar: HTMLElement) {
  const popup_duration = 600;
  const hold_duration = 300;
  const hold_tolerance = 10;
  const popup_border = 2;
  const scroll_edge = 60;
  const scroll_speed = 6;

  let dates: HTMLElement[] = [];

  const popup = document.createElement("div");
  popup.className = "popup";

  document.body.append(popup);

  let start = -1;
  let clear_timeout: number | undefined;
  let hold_timeout: number | undefined;
  let touch_x = 0;
  let touch_y = 0;

  function select(end: number) {
    const first = Math.min(start, end);
    const last = Math.max(start, end);

    dates.forEach((date, i) => {
      date.classList.toggle("selected", i >= first && i <= last);
    });

    const num_days = last - first + 1;
    popup.innerHTML = `${num_days} ${num_days === 1 ? "day" : "days"}`;
  }

  function show_popup(date: HTMLElement) {
    popup.classList.add("visible");

    // keep the popup on the page while its tail still points at the date
    const center = date.offsetLeft + date.offsetWidth / 2;
    const min = popup.offsetWidth / 2 + popup_border;
    const max = document.documentElement.clientWidth - min;
    const left = Math.max(min, Math.min(center, max));

    popup.style.left = `${left}px`;
    popup.style.top = `${date.offsetTop}px`;
    popup.style.setProperty("--tail-offset", `${center - left}px`);
  }

  function clear() {
    dates.forEach((date) => date.classList.remove("selected"));
    popup.classList.remove("visible");
  }

  function start_drag(index: number) {
    window.clearTimeout(clear_timeout);
    clear();

    start = index;
    select(index);
  }

  function drag_to(target: Element | null) {
    const index = dates.indexOf(target as HTMLElement);

    if (start === -1 || index === -1) return;

    // moving within the first cell is not a drag yet
    if (index === start && !popup.classList.contains("visible")) return;

    select(index);
    show_popup(dates[index]);
  }

  function end_drag() {
    if (start === -1) return;

    start = -1;
    clear_timeout = window.setTimeout(clear, popup_duration);
  }

  // scroll while the finger is held near the top or bottom of the screen
  function auto_scroll() {
    if (start === -1) return;

    if (popup.classList.contains("visible")) {
      if (touch_y < scroll_edge) window.scrollBy(0, -scroll_speed);
      if (touch_y > window.innerHeight - scroll_edge) {
        window.scrollBy(0, scroll_speed);
      }

      drag_to(document.elementFromPoint(touch_x, touch_y));
    }

    window.requestAnimationFrame(auto_scroll);
  }

  function reset() {
    window.clearTimeout(clear_timeout);
    window.clearTimeout(hold_timeout);
    clear();

    start = -1;
    dates = Array.from(calendar.querySelectorAll<HTMLElement>(".date"));
  }

  calendar.addEventListener("mousedown", (event) => {
    const index = dates.indexOf(event.target as HTMLElement);

    if (event.button !== 0 || index === -1) return;

    start_drag(index);
  });

  calendar.addEventListener("mouseover", (event) => {
    // the button may have been released outside of the window
    if (!(event.buttons & 1)) end_drag();

    drag_to(event.target as HTMLElement);
  });

  document.addEventListener("mouseup", (event) => {
    if (event.button === 0) end_drag();
  });

  // on touch screens the drag starts after a short hold, so swiping still scrolls
  calendar.addEventListener(
    "touchstart",
    (event) => {
      window.clearTimeout(hold_timeout);

      const index = dates.indexOf(event.target as HTMLElement);

      if (event.touches.length > 1 || index === -1) return;

      touch_x = event.touches[0].clientX;
      touch_y = event.touches[0].clientY;
      hold_timeout = window.setTimeout(() => {
        start_drag(index);
        auto_scroll();
      }, hold_duration);
    },
    { passive: true },
  );

  calendar.addEventListener(
    "touchmove",
    (event) => {
      const { clientX, clientY } = event.touches[0];

      if (start === -1) {
        const distance = Math.hypot(clientX - touch_x, clientY - touch_y);

        if (distance > hold_tolerance) window.clearTimeout(hold_timeout);
        return;
      }

      event.preventDefault();

      touch_x = clientX;
      touch_y = clientY;

      // touch events always target the first cell, so look up the current one
      drag_to(document.elementFromPoint(clientX, clientY));
    },
    { passive: false },
  );

  calendar.addEventListener("touchend", (event) => {
    window.clearTimeout(hold_timeout);

    // skip the mouse events that browsers emulate after a touch
    if (start !== -1) event.preventDefault();

    end_drag();
  });

  calendar.addEventListener("touchcancel", () => {
    window.clearTimeout(hold_timeout);
    end_drag();
  });

  calendar.addEventListener("contextmenu", (event) => {
    if (start !== -1) event.preventDefault();
  });

  return reset;
}

function setup_pagination(change_year: (offset: number) => void) {
  document.querySelectorAll(".previous").forEach((button) => {
    button.addEventListener("click", () => change_year(-1));
  });

  document.querySelectorAll(".next").forEach((button) => {
    button.addEventListener("click", () => change_year(1));
  });

  // start from the top of the new year when using the bottom buttons
  document.querySelector(".footer")!.addEventListener("click", (event) => {
    if (event.target instanceof HTMLButtonElement) window.scrollTo(0, 0);
  });
}

// not part of the built-in types, only Chromium browsers support it
interface InstallPromptEvent extends Event {
  prompt(): Promise<unknown>;
}

function setup_install_banner() {
  const dismissed_key = "install-dismissed";

  const banner = document.getElementById("banner")!;
  const install = document.getElementById("install")!;

  let install_prompt: InstallPromptEvent | undefined;

  function show() {
    if (window.matchMedia("(display-mode: standalone)").matches) return;
    if (localStorage.getItem(dismissed_key)) return;

    banner.classList.add("visible");
  }

  function hide() {
    banner.classList.remove("visible");
  }

  // browsers only send this while the calendar is not installed
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();

    install_prompt = event as InstallPromptEvent;
    show();
  });

  window.addEventListener("appinstalled", hide);

  install.addEventListener("click", () => {
    install_prompt?.prompt();
    hide();
  });

  document.getElementById("dismiss")!.addEventListener("click", () => {
    hide();
    localStorage.setItem(dismissed_key, "true");
  });

  // iOS has no install prompt, so explain the steps instead
  if ("standalone" in navigator && !navigator.standalone) {
    document.getElementById("banner-text")!.innerHTML =
      "To install, tap Share then Add to Home Screen";
    install.remove();
    show();
  }
}

const calendar = document.getElementById("calender")!;

const reset_selection = setup_selection(calendar);

function change_year(offset: number) {
  year += offset;

  setup(calendar);
  reset_selection();
}

function scroll_to_today() {
  // larger screens fit several months at once
  if (!window.matchMedia("(max-width: 800px)").matches) return;

  const today = document.querySelector(".today");

  if (!today) return;

  today.closest(".month")!.parentElement!.scrollIntoView();
  today.scrollIntoView({ block: "nearest" });
}

setup_pagination(change_year);
change_year(0);

// browsers restore the old scroll position on reload, which overrides ours
window.history.scrollRestoration = "manual";
scroll_to_today();

window.addEventListener("pageshow", (event) => {
  if (event.persisted) scroll_to_today();
});

// an installed app can stay open for days, so reload it when the date changes
document.addEventListener("visibilitychange", () => {
  if (document.hidden) return;

  if (new Date().toDateString() !== now.toDateString()) {
    window.location.reload();
  }
});

setup_install_banner();
