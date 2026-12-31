const STORAGE_KEY = "carepoint_appointments_v1";

const doctorsByDepartment = {
  "General Medicine": ["Dr. Ananya Rao", "Dr. Karthik Iyer"],
  "Cardiology": ["Dr. Meera Nair", "Dr. Arjun Kumar"],
  "Dermatology": ["Dr. Nisha Menon", "Dr. Rahul Das"],
  "Pediatrics": ["Dr. Priya Shah", "Dr. Sanjay Bose"]
};

const form = document.getElementById("bookingForm");
const department = document.getElementById("department");
const doctor = document.getElementById("doctor");
const dateInput = document.getElementById("date");
const message = document.getElementById("formMessage");
const appointmentList = document.getElementById("appointmentList");
const searchInput = document.getElementById("searchAppointments");
const statusFilter = document.getElementById("statusFilter");

const today = new Date();
const localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
dateInput.min = localToday;

function getAppointments() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}

function saveAppointments(items) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

department.addEventListener("change", () => {
  doctor.innerHTML = '<option value="">Select a doctor</option>';
  (doctorsByDepartment[department.value] || []).forEach(name => {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    doctor.appendChild(option);
  });
});

function showMessage(text, type) {
  message.textContent = text;
  message.className = `form-message ${type}`;
}

form.addEventListener("submit", event => {
  event.preventDefault();
  if (!form.reportValidity()) return;

  const selectedDate = dateInput.value;
  if (selectedDate < localToday) {
    showMessage("Please choose today or a future date.", "error");
    return;
  }

  const booking = {
    id: (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
    patient: document.getElementById("patientName").value.trim(),
    phone: document.getElementById("phone").value.trim(),
    email: document.getElementById("email").value.trim(),
    department: department.value,
    doctor: doctor.value,
    date: selectedDate,
    time: document.getElementById("time").value,
    reason: document.getElementById("reason").value.trim(),
    createdAt: new Date().toISOString()
  };

  if (!booking.patient || !booking.phone || !booking.department || !booking.doctor || !booking.date || !booking.time) {
    showMessage("Please complete all required fields.", "error");
    return;
  }

  const appointments = getAppointments();
  const slotTaken = appointments.some(item =>
    item.date === booking.date && item.time === booking.time && item.doctor === booking.doctor
  );
  if (slotTaken) {
    showMessage("That doctor already has a booking at this time. Please select another slot.", "error");
    return;
  }

  appointments.push(booking);
  saveAppointments(appointments);
  form.reset();
  doctor.innerHTML = '<option value="">Select a doctor</option>';
  dateInput.min = localToday;
  showMessage("Appointment saved successfully on this device.", "success");
  renderAppointments();
  document.getElementById("appointments").scrollIntoView({ behavior: "smooth" });
});

function formatDate(value) {
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    day: "numeric", month: "short", year: "numeric"
  });
}

function renderAppointments() {
  const term = searchInput.value.trim().toLowerCase();
  const filter = statusFilter.value;
  const nowDate = localToday;
  const items = getAppointments()
    .filter(item => `${item.patient} ${item.doctor} ${item.department}`.toLowerCase().includes(term))
    .filter(item => filter === "all" || (filter === "upcoming" ? item.date >= nowDate : item.date < nowDate))
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

  appointmentList.innerHTML = "";
  if (!items.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "No matching appointments found.";
    appointmentList.appendChild(empty);
    return;
  }

  items.forEach(item => {
    const card = document.createElement("article");
    card.className = "appointment-item";

    const main = document.createElement("div");
    main.className = "appointment-main";
    const name = document.createElement("strong");
    name.textContent = item.patient;
    const details = document.createElement("small");
    details.textContent = `${item.department} · ${item.doctor}`;
    main.append(name, details);

    const meta = document.createElement("div");
    meta.className = "appointment-meta";
    const date = document.createElement("strong");
    date.textContent = `${formatDate(item.date)} · ${item.time}`;
    const phone = document.createElement("span");
    phone.textContent = item.phone;
    meta.append(date, phone);

    if (item.date >= nowDate) {
      const cancel = document.createElement("button");
      cancel.className = "cancel-btn";
      cancel.type = "button";
      cancel.textContent = "Cancel";
      cancel.addEventListener("click", () => {
        if (!window.confirm(`Cancel the appointment for ${item.patient}?`)) return;
        saveAppointments(getAppointments().filter(entry => entry.id !== item.id));
        renderAppointments();
      });
      meta.appendChild(cancel);
    }

    card.append(main, meta);
    appointmentList.appendChild(card);
  });
}

searchInput.addEventListener("input", renderAppointments);
statusFilter.addEventListener("change", renderAppointments);
renderAppointments();
