import "./style.css";

const now = new Date();

let year = now.getFullYear();

document.querySelector<HTMLDivElement>("#app")!.innerHTML = `
  <div>
    <h1 style = 'text-shadow: 2px 2px 2px rgba(0, 0, 0, 0.7);'>${year}</h1>
    <div class="calendar" id="calender">
    </div>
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

  month_containers.forEach((month) => calendar.append(month));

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

  const dates = Array.from(calendar.querySelectorAll<HTMLElement>(".date"));

  const popup = document.createElement("div");
  popup.className = "popup";

  document.body.append(popup);

  let start = -1;
  let clear_timeout: number | undefined;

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
    popup.style.left = `${date.offsetLeft + date.offsetWidth / 2}px`;
    popup.style.top = `${date.offsetTop}px`;
    popup.classList.add("visible");
  }

  function clear() {
    dates.forEach((date) => date.classList.remove("selected"));
    popup.classList.remove("visible");
  }

  function end_drag() {
    if (start === -1) return;

    start = -1;
    clear_timeout = window.setTimeout(clear, popup_duration);
  }

  calendar.addEventListener("mousedown", (event) => {
    const index = dates.indexOf(event.target as HTMLElement);

    if (event.button !== 0 || index === -1) return;

    window.clearTimeout(clear_timeout);
    clear();

    start = index;
    select(index);
  });

  calendar.addEventListener("mouseover", (event) => {
    // the button may have been released outside of the window
    if (!(event.buttons & 1)) end_drag();

    const index = dates.indexOf(event.target as HTMLElement);

    if (start === -1 || index === -1) return;

    // moving within the first cell is not a drag yet
    if (index === start && !popup.classList.contains("visible")) return;

    select(index);
    show_popup(dates[index]);
  });

  document.addEventListener("mouseup", (event) => {
    if (event.button === 0) end_drag();
  });
}

const calendar = document.getElementById("calender")!;

setup(calendar);
setup_selection(calendar);
