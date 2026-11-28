// ==========================================================================
// LÓGICA DO WINDOW POPUP MODAL (Guia de Medidas de Cabelo P, M, G)
// ==========================================================================

document.addEventListener("DOMContentLoaded", () => {
  const modal = document.getElementById("modalMedidas");
  const openButtons = document.querySelectorAll(".btn-trigger-modal");
  const closeButton = document.querySelector(".btn-close-modal");

  // Abre o Modal de Medidas
  const openModal = () => {
    if (modal) {
      modal.classList.add("modal-active");
      document.body.style.overflow = "hidden"; // Bloqueia o scroll do fundo
    }
  };

  // Fecha o Modal de Medidas
  const closeModal = () => {
    if (modal) {
      modal.classList.remove("modal-active");
      document.body.style.overflow = ""; // Libera o scroll do fundo
    }
  };

  // Vincula o clique de abertura em todos os botões de guia de tamanho
  openButtons.forEach(button => {
    button.addEventListener("click", (e) => {
      e.preventDefault();
      openModal();
    });
  });

  // Fecha no botão "✕"
  if (closeButton) {
    closeButton.addEventListener("click", closeModal);
  }

  // Fecha se clicar na cortina escura ao redor do modal
  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) {
        closeModal();
      }
    });
  }

  // Fecha ao apertar a tecla "Esc" do teclado
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal && modal.classList.contains("modal-active")) {
      closeModal();
    }
  });

  // ==========================================================================
  // LÓGICA INTELIGENTE DOS CARROSSÉIS INDEPENDENTES
  // ==========================================================================
  const categoryBlocks = document.querySelectorAll(".category-block");

  categoryBlocks.forEach((block) => {
    const track = block.querySelector(".carousel-track");
    const prevBtn = block.querySelector(".carousel-btn.prev");
    const nextBtn = block.querySelector(".carousel-btn.next");

    if (!track || !prevBtn || !nextBtn) return;

    // Calcula dinamicamente a largura do card + o gap de 20px
    const getScrollAmount = () => {
      const card = track.querySelector(".service-card");
      if (card) {
        return card.getBoundingClientRect().width + 20; 
      }
      return 290;
    };

    // Clique Avançar
    nextBtn.addEventListener("click", () => {
      track.scrollBy({
        left: getScrollAmount(),
        behavior: "smooth"
      });
    });

    // Clique Voltar
    prevBtn.addEventListener("click", () => {
      track.scrollBy({
        left: -getScrollAmount(),
        behavior: "smooth"
      });
    });

    // Controle visual de opacidade e exibição das setas
    const toggleButtons = () => {
      const scrollLeft = track.scrollLeft;
      const maxScrollLeft = track.scrollWidth - track.clientWidth;

      if (maxScrollLeft <= 10) {
        prevBtn.style.display = "none";
        nextBtn.style.display = "none";
        return;
      } else if (window.innerWidth > 768) {
        prevBtn.style.display = "flex";
        nextBtn.style.display = "flex";
      }

      // Seta Esquerda (Voltar)
      if (scrollLeft <= 5) {
        prevBtn.style.opacity = "0.3";
        prevBtn.style.pointerEvents = "none";
      } else {
        prevBtn.style.opacity = "1";
        prevBtn.style.pointerEvents = "auto";
      }

      // Seta Direita (Avançar)
      if (scrollLeft >= maxScrollLeft - 5) {
        nextBtn.style.opacity = "0.3";
        nextBtn.style.pointerEvents = "none";
      } else {
        nextBtn.style.opacity = "1";
        nextBtn.style.pointerEvents = "auto";
      }
    };

    track.addEventListener("scroll", toggleButtons);
    window.addEventListener("resize", toggleButtons);
    setTimeout(toggleButtons, 300);
  });
});

// ==========================================================================
// BLOQUEIO ANTI-DOWNLOAD DE IMAGENS (Botão Direito)
// ==========================================================================
document.addEventListener("contextmenu", (e) => {
  if (e.target.tagName === "IMG") {
    e.preventDefault();
  }
}, false);


// ==========================================================================
// FIREBASE E FLUXO DE AGENDAMENTO EM ETAPAS
// ==========================================================================
const BOOKING_API_URL = "https://espacopriscilaoliveira.vercel.app/api/agendar";
const AVAILABILITY_API_URL = "https://espacopriscilaoliveira.vercel.app/api/disponibilidade";
const BOOKING_SLOT_INTERVAL = 30;
const DEFAULT_SERVICE_DURATION = 60;
const SERVICE_SCHEDULES = {
  hair: { label: "Cabelo", professional: "Lilian", days: [2, 3, 4, 5, 6], openMinutes: 10 * 60, closeMinutes: 19 * 60 },
  nails: { label: "Unhas", professional: "Priscila", days: [2, 3, 4, 5, 6], openMinutes: 10 * 60, closeMinutes: 19 * 60 },
  aesthetics: { label: "Sobrancelha/Estética", professional: "Lilian", days: [1, 4], openMinutes: 13 * 60 + 30, closeMinutes: 19 * 60 },
  massage: { label: "Massagens", days: [], openMinutes: 0, closeMinutes: 0, comingSoon: true }
};

const bookingState = {
  currentStep: 1,
  selectedServices: new Map(),
  selectedDate: "",
  selectedTime: "",
  bookingsForDate: [],
  availabilityLoaded: false,
  idempotencyKey: ""
};

const getCategoryKey = (categoryName) => {
  const normalized = categoryName.toLowerCase();
  if (normalized.includes("capilar")) return "hair";
  if (normalized.includes("unha")) return "nails";
  if (normalized.includes("massoterapia") || normalized.includes("massagem")) return "massage";
  if (normalized.includes("olhar") || normalized.includes("sobrancelha") || normalized.includes("estética")) return "aesthetics";
  return "hair";
};

const getSelectedSchedule = () => {
  const categoryKeys = [...new Set(
    [...bookingState.selectedServices.values()].map((service) => service.category)
  )];
  const activeRules = categoryKeys
    .map((category) => SERVICE_SCHEDULES[category])
    .filter((rule) => rule && !rule.comingSoon);

  if (!activeRules.length) return SERVICE_SCHEDULES.hair;

  return {
    days: activeRules.reduce(
      (allowedDays, rule) => allowedDays.filter((day) => rule.days.includes(day)),
      [...activeRules[0].days]
    ),
    openMinutes: Math.max(...activeRules.map((rule) => rule.openMinutes)),
    closeMinutes: Math.min(...activeRules.map((rule) => rule.closeMinutes)),
    categoryKeys
  };
};

const getScheduleMessage = () => {
  const categories = [...new Set(
    [...bookingState.selectedServices.values()].map((service) => service.category)
  )];
  const hasAesthetics = categories.includes("aesthetics");
  const hasHairOrNails = categories.some((category) => category === "hair" || category === "nails");

  if (hasAesthetics && hasHairOrNails) {
    return "Para combinar estes serviços, escolha uma quinta-feira entre 13:30 e 19:00.";
  }
  if (hasAesthetics) {
    return "Sobrancelha/Estética atende somente às segundas e quintas, das 13:30 às 19:00.";
  }
  return "Cabelo e Unhas atendem de terça-feira a sábado, das 10:00 às 19:00.";
};

const updateScheduleNotice = () => {
  const notice = document.getElementById("bookingScheduleNotice");
  if (notice) notice.textContent = getScheduleMessage();
};

const parseServiceDuration = (metaText) => {
  const normalized = metaText.toLowerCase();
  const hourMatch = normalized.match(/(\d+)h(?:\s*(\d+)\s*(?:min)?)?/);
  if (hourMatch) {
    return Number(hourMatch[1]) * 60 + Number(hourMatch[2] || 0);
  }

  const minuteMatch = normalized.match(/(\d+)\s*min/);
  return minuteMatch ? Number(minuteMatch[1]) : DEFAULT_SERVICE_DURATION;
};

const formatDuration = (minutes) => {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (!hours) return `${remainingMinutes} min`;
  if (!remainingMinutes) return `${hours}h`;
  return `${hours}h ${remainingMinutes}min`;
};

const timeToMinutes = (time) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

const minutesToTime = (minutes) => {
  const hours = String(Math.floor(minutes / 60)).padStart(2, "0");
  const mins = String(minutes % 60).padStart(2, "0");
  return `${hours}:${mins}`;
};

const isDecemberBookingBlocked = (date) => /^2026-12-\d{2}$/.test(date);

const isBookingDayAllowed = (dateValue) => {
  if (isDecemberBookingBlocked(dateValue)) return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) return false;
  const [year, month, day] = dateValue.split("-").map(Number);
  const selectedDate = new Date(year, month - 1, day);
  return getSelectedSchedule().days.includes(selectedDate.getDay());
};

const isBookingTimeAllowed = (time) => {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return false;
  const schedule = getSelectedSchedule();
  const minutes = timeToMinutes(time);
  return minutes >= schedule.openMinutes && minutes <= schedule.closeMinutes;
};

const getSelectedDuration = () => [...bookingState.selectedServices.values()]
  .reduce((total, service) => total + service.duration, 0);

const getSelectedCategoryKeys = () => [...new Set(
  [...bookingState.selectedServices.values()].map((service) => service.category)
)];

const getSelectedProfessionals = () => [...new Set(
  getSelectedCategoryKeys().map((category) => SERVICE_SCHEDULES[category]?.professional).filter(Boolean)
)];

const normalizeServiceName = (value) => String(value || "")
  .trim()
  .toLocaleLowerCase("pt-BR");

const getBookingCategoryKeys = (booking) => {
  const validCategories = new Set(Object.keys(SERVICE_SCHEDULES));
  const storedCategories = Array.isArray(booking.categorias)
    ? booking.categorias
    : (typeof booking.categoria === "string" ? [booking.categoria] : []);
  const normalizedStoredCategories = [...new Set(
    storedCategories.filter((category) => validCategories.has(category))
  )];

  if (normalizedStoredCategories.length) return normalizedStoredCategories;

  const serviceNames = Array.isArray(booking.servicos)
    ? booking.servicos
    : (typeof booking.servico === "string" ? booking.servico.split(",") : []);
  const catalog = new Map();

  document.querySelectorAll(".service-card").forEach((card) => {
    const name = card.querySelector("h4")?.textContent;
    const categoryName = card.closest(".category-block")
      ?.querySelector(".category-text h3")
      ?.childNodes[0]
      ?.textContent
      ?.trim();

    if (name && categoryName) {
      catalog.set(normalizeServiceName(name), getCategoryKey(categoryName));
    }
  });

  const inferredCategories = serviceNames
    .map((serviceName) => catalog.get(normalizeServiceName(serviceName)))
    .filter(Boolean);

  return inferredCategories.length ? [...new Set(inferredCategories)] : null;
};

const getBookingProfessionals = (booking) => {
  const storedProfessionals = Array.isArray(booking.profissionais)
    ? booking.profissionais.map((name) => String(name).trim()).filter(Boolean)
    : [];

  if (storedProfessionals.length) return [...new Set(storedProfessionals)];

  const bookingCategories = getBookingCategoryKeys(booking);
  if (!bookingCategories) return null;
  return [...new Set(
    bookingCategories.map((category) => SERVICE_SCHEDULES[category]?.professional).filter(Boolean)
  )];
};

const bookingUsesSelectedProfessional = (booking) => {
  const selectedProfessionals = getSelectedProfessionals();
  const bookingProfessionals = getBookingProfessionals(booking);

  // Registros sem identificação suficiente bloqueiam todas as profissionais por segurança.
  if (!bookingProfessionals) return true;
  return selectedProfessionals.some((professional) => bookingProfessionals.includes(professional));
};

const getSelectedServiceNames = () => [...bookingState.selectedServices.values()]
  .map((service) => service.name);

const createIdempotencyKey = () => {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `booking-${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

const getSelectedServiceValues = () => [...bookingState.selectedServices.values()]
  .map((service) => {
    const displayedPrice = service.meta.split("•")[0].trim() || "Valor sob consulta";
    return `${service.name}: ${displayedPrice}`;
  })
  .join(" | ");

const isSlotUnavailable = (slotMinutes) => {
  const selectedDuration = getSelectedDuration();
  if (!selectedDuration || !bookingState.availabilityLoaded) return true;
  if (slotMinutes > getSelectedSchedule().closeMinutes) return true;

  return bookingState.bookingsForDate.some((booking) => {
    if (booking.status === "cancelado") return false;
    if (!bookingUsesSelectedProfessional(booking)) return false;
    const bookingStart = timeToMinutes(booking.horario || "00:00");
    const bookingDuration = Number(booking.duracaoTotal) || DEFAULT_SERVICE_DURATION;
    const bookingEnd = bookingStart + bookingDuration;
    const candidateEnd = slotMinutes + selectedDuration;
    return slotMinutes < bookingEnd && candidateEnd > bookingStart;
  });
};

const updateStepButtons = () => {
  const stepOneNext = document.querySelector('[data-booking-step="1"] [data-next-step="2"]');
  const stepTwoNext = document.querySelector('[data-booking-step="2"] [data-next-step="3"]');
  if (stepOneNext) stepOneNext.disabled = bookingState.selectedServices.size === 0;
  if (stepTwoNext) stepTwoNext.disabled = !bookingState.selectedDate || !bookingState.selectedTime;
};

const updateServiceSummary = () => {
  updateScheduleNotice();
  const countElement = document.getElementById("bookingServiceCount");
  const durationElement = document.getElementById("bookingTotalDuration");
  const count = bookingState.selectedServices.size;
  const duration = getSelectedDuration();
  const names = document.getElementById("bookingSelectedNames");
  if (names) {
    names.hidden = !count;
    names.replaceChildren(...[...bookingState.selectedServices.values()].map(({ name }) => {
      const item = document.createElement("li");
      item.textContent = name;
      return item;
    }));
  }

  if (countElement) {
    countElement.textContent = count
      ? `${count} ${count === 1 ? "serviço selecionado" : "serviços selecionados"}`
      : "Nenhum serviço selecionado";
  }
  if (durationElement) {
    durationElement.textContent = `Duração estimada: ${formatDuration(duration)}`;
  }

  if (bookingState.selectedDate && !isBookingDayAllowed(bookingState.selectedDate)) {
    bookingState.selectedDate = "";
    bookingState.selectedTime = "";
    bookingState.bookingsForDate = [];
    bookingState.availabilityLoaded = false;
    const dateInput = document.getElementById("bookingDate");
    const status = document.getElementById("bookingAvailabilityStatus");
    if (dateInput) dateInput.value = "";
    if (status) status.textContent = getScheduleMessage();
  }

  if (bookingState.selectedTime && (
    !isBookingTimeAllowed(bookingState.selectedTime)
    || isSlotUnavailable(timeToMinutes(bookingState.selectedTime))
  )) {
    bookingState.selectedTime = "";
    const hiddenTime = document.getElementById("bookingTime");
    if (hiddenTime) hiddenTime.value = "";
  }

  renderTimeSlots();
  updateStepButtons();
};

const renderServiceOptions = () => {
  const grid = document.getElementById("bookingServicesGrid");
  if (!grid) return;
  const filters = document.getElementById("bookingCategoryFilters");
  const categories = { hair: "Cabelo", nails: "Unhas", aesthetics: "Sobrancelhas", massage: "Massagens · Em breve" };
  let activeCategory = "hair";
  const filterButtons = new Map();
  const serviceButtons = new Map();
  const updateFilters = () => {
    for (const [category, button] of filterButtons) {
      const count = [...bookingState.selectedServices.values()].filter((service) => service.category === category).length;
      button.textContent = categories[category] + (count ? ` · ${count}` : "");
      button.setAttribute("aria-pressed", String(category === activeCategory));
    }
    for (const [button, category] of serviceButtons) button.hidden = category !== activeCategory;
  };
  for (const category of Object.keys(categories)) {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-controls", grid.id);
    button.addEventListener("click", () => {
      activeCategory = category;
      updateFilters();
    });
    filterButtons.set(category, button);
    filters.append(button);
  }

  const services = [...document.querySelectorAll(".service-card")].map((card, index) => {
    const categoryName = card.closest(".category-block")?.querySelector(".category-text h3")?.childNodes[0]?.textContent.trim() || "";
    const category = getCategoryKey(categoryName);
    const name = card.querySelector("h4")?.textContent.trim();
    const meta = card.querySelector(".service-meta")?.textContent.trim() || "";
    return {
      id: `service-${index}`,
      name,
      meta,
      category,
      comingSoon: SERVICE_SCHEDULES[category]?.comingSoon === true,
      duration: parseServiceDuration(meta)
    };
  }).filter((service) => service.name);

  services.forEach((service) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "booking-service-card";
    button.dataset.serviceId = service.id;
    button.setAttribute("aria-pressed", "false");

    const title = document.createElement("strong");
    title.textContent = service.name;
    const meta = document.createElement("span");
    meta.textContent = service.meta.split("•")[0].trim() || "Valor sob consulta";
    const duration = document.createElement("small");
    duration.textContent = service.comingSoon
      ? "Em breve"
      : `Duração estimada: ${formatDuration(service.duration)}`;
    if (service.comingSoon) {
      button.disabled = true;
      button.classList.add("is-coming-soon");
      button.setAttribute("aria-disabled", "true");
      button.title = "Massagens estarão disponíveis em breve.";
    }
    const check = document.createElement("span");
    check.className = "booking-service-check";
    check.textContent = "✓";
    check.setAttribute("aria-hidden", "true");

    button.append(title, meta, duration, check);
    button.addEventListener("click", () => {
      if (service.comingSoon) return;
      if (bookingState.selectedServices.has(service.id)) {
        bookingState.selectedServices.delete(service.id);
        button.classList.remove("is-selected");
        button.setAttribute("aria-pressed", "false");
      } else {
        bookingState.selectedServices.set(service.id, service);
        button.classList.add("is-selected");
        button.setAttribute("aria-pressed", "true");
      }
      updateServiceSummary();
      updateFilters();
    });
    serviceButtons.set(button, service.category);
    grid.appendChild(button);
  });
  updateFilters();
};

const renderTimeSlots = () => {
  const grid = document.getElementById("bookingTimeGrid");
  if (!grid) return;
  grid.replaceChildren();

  const schedule = getSelectedSchedule();
  for (let minutes = schedule.openMinutes; minutes <= schedule.closeMinutes; minutes += BOOKING_SLOT_INTERVAL) {
    const time = minutesToTime(minutes);
    const button = document.createElement("button");
    const unavailable = !bookingState.selectedDate || isSlotUnavailable(minutes);

    button.type = "button";
    button.className = "booking-time-button";
    button.textContent = time;
    button.dataset.time = time;
    button.disabled = unavailable;
    button.setAttribute("aria-pressed", String(bookingState.selectedTime === time));

    if (bookingState.selectedTime === time) button.classList.add("is-selected");
    if (unavailable) button.classList.add("is-unavailable");

    button.addEventListener("click", () => {
      if (button.disabled) return;
      bookingState.selectedTime = time;
      document.getElementById("bookingTime").value = time;
      grid.querySelectorAll(".booking-time-button").forEach((slot) => {
        const isSelected = slot.dataset.time === time;
        slot.classList.toggle("is-selected", isSelected);
        slot.setAttribute("aria-pressed", String(isSelected));
      });
      updateStepButtons();
    });

    grid.appendChild(button);
  }
};

const loadBookingsForDate = async (date) => {
  const status = document.getElementById("bookingAvailabilityStatus");
  const decemberBlocked = isDecemberBookingBlocked(date);
  document.getElementById("bookingDecemberNotice").hidden = !decemberBlocked;
  document.getElementById("bookingAvailability").hidden = decemberBlocked;
  bookingState.selectedDate = isBookingDayAllowed(date) ? date : "";
  bookingState.selectedTime = "";
  bookingState.bookingsForDate = [];
  bookingState.availabilityLoaded = false;
  bookingState.idempotencyKey = "";
  document.getElementById("bookingTime").value = "";
  updateStepButtons();
  renderTimeSlots();

  if (!date) {
    if (status) status.textContent = "Escolha uma data para consultar.";
    return;
  }

  if (decemberBlocked) {
    if (status) status.textContent = "Indisponível para esta data.";
    const dialog = document.getElementById("bookingDecemberDialog");
    if (dialog && !dialog.open) dialog.showModal();
    return;
  }

  if (!isBookingDayAllowed(date)) {
    updateScheduleNotice();
    if (status) status.textContent = "Essa data não está disponível para os serviços escolhidos.";
    return;
  }

  if (status) status.textContent = "Consultando disponibilidade...";

  try {
    const response = await fetch(`${AVAILABILITY_API_URL}?data=${encodeURIComponent(date)}`, {
      headers: { "Accept": "application/json" },
      cache: "no-store"
    });
    const result = await response.json().catch(() => ({}));
    if (bookingState.selectedDate !== date) return;
    if (!response.ok || !result.success) {
      throw new Error(result.error || "Falha ao consultar disponibilidade.");
    }
    bookingState.bookingsForDate = Array.isArray(result.agendamentos) ? result.agendamentos : [];
    bookingState.availabilityLoaded = true;
    if (status) status.textContent = "Disponibilidade atualizada.";
  } catch (error) {
    if (bookingState.selectedDate !== date) return;
    console.error("Erro ao consultar horários:", error);
    if (status) status.textContent = "Não foi possível consultar os horários. Tente novamente.";
  }

  renderTimeSlots();
};

const goToBookingStep = (step) => {
  bookingState.currentStep = step;

  document.querySelectorAll("[data-booking-step]").forEach((panel) => {
    const active = Number(panel.dataset.bookingStep) === step;
    panel.classList.toggle("is-active", active);
    panel.hidden = !active;
  });

  document.querySelectorAll("[data-progress-step]").forEach((item) => {
    const itemStep = Number(item.dataset.progressStep);
    item.classList.toggle("is-active", itemStep === step);
    item.classList.toggle("is-complete", itemStep < step);
  });

  if (step === 2) updateScheduleNotice();
  if (step === 3) renderBookingReview();
  document.getElementById("agendamento")?.scrollIntoView({ behavior: "smooth", block: "start" });
};

const renderBookingReview = () => {
  const review = document.getElementById("bookingReview");
  if (!review) return;

  const services = getSelectedServiceNames();
  const formattedDate = bookingState.selectedDate.split("-").reverse().join("/");
  review.replaceChildren();

  const title = document.createElement("strong");
  title.textContent = "Resumo do agendamento";
  const serviceText = document.createElement("p");
  serviceText.textContent = services.join(", ");
  const scheduleText = document.createElement("p");
  scheduleText.textContent = `${formattedDate} às ${bookingState.selectedTime} • ${formatDuration(getSelectedDuration())}`;
  review.append(title, serviceText, scheduleText);
};

const formatGoogleCalendarDate = (date) => {
  const pad = (value) => String(value).padStart(2, "0");
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate())
  ].join("") + "T" + [
    pad(date.getHours()),
    pad(date.getMinutes()),
    "00"
  ].join("");
};

const buildGoogleCalendarUrl = ({ nome, servicos, data, horario, duracaoTotal }) => {
  const startDate = new Date(`${data}T${horario}:00`);
  const endDate = new Date(startDate.getTime() + duracaoTotal * 60 * 1000);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `Agendamento - ${servicos.join(", ")}`,
    dates: `${formatGoogleCalendarDate(startDate)}/${formatGoogleCalendarDate(endDate)}`,
    details: `Solicitação de agendamento de ${nome}. Serviços: ${servicos.join(", ")}. Aguarde a confirmação pelo WhatsApp.`,
    location: "Pç. Heitor Bastos Tigre, 16355 - Recreio dos Bandeirantes, Rio de Janeiro - RJ, 22790-550",
    ctz: "America/Sao_Paulo"
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};

const showBookingConfirmation = ({ calendarUrl, whatsappUrl, codigoAgendamento, warnings = [] }) => {
  const confirmation = document.getElementById("bookingConfirmation");
  if (!confirmation) return;

  const message = document.createElement("p");
  message.textContent = `Agendamento confirmado! Código: ${codigoAgendamento}. Seu horário está reservado.`;

  const calendarButton = document.createElement("a");
  calendarButton.className = "btn-google-calendar";
  calendarButton.href = calendarUrl;
  calendarButton.target = "_blank";
  calendarButton.rel = "noopener noreferrer";
  calendarButton.textContent = "📅 Adicionar ao meu Google Agenda";

  const whatsappFallback = document.createElement("a");
  whatsappFallback.className = "booking-whatsapp-fallback";
  whatsappFallback.href = whatsappUrl;
  whatsappFallback.target = "_blank";
  whatsappFallback.rel = "noopener noreferrer";
  whatsappFallback.textContent = "Avisar a Priscila pelo WhatsApp";

  const nodes = [message, calendarButton, whatsappFallback];
  if (warnings.length) {
    const warning = document.createElement("small");
    warning.textContent = "O horário está confirmado, mas alguma notificação pode não ter sido enviada. Informe o código pelo WhatsApp.";
    nodes.push(warning);
  }
  confirmation.replaceChildren(...nodes);
  confirmation.hidden = false;
};

async function handleBookingSubmit(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const submitButton = form.querySelector(".btn-booking-submit");
  const statusElement = document.getElementById("bookingStatus");
  const confirmation = document.getElementById("bookingConfirmation");
  const nome = document.getElementById("bookingName").value.trim();
  const email = document.getElementById("bookingEmail").value.trim();
  const telefone = document.getElementById("bookingPhone").value.trim();
  const servicos = getSelectedServiceNames();
  const data = bookingState.selectedDate;
  const horario = bookingState.selectedTime;

  if (!nome || !email || !telefone || !servicos.length || !data || !horario) {
    statusElement.textContent = "Revise as etapas e preencha todos os dados.";
    return;
  }

  if (!isBookingDayAllowed(data) || !isBookingTimeAllowed(horario)) {
    statusElement.textContent = getScheduleMessage();
    return;
  }

  bookingState.idempotencyKey ||= createIdempotencyKey();
  submitButton.disabled = true;
  submitButton.textContent = "Confirmando...";
  statusElement.textContent = "";
  confirmation.hidden = true;

  try {
    const response = await fetch(BOOKING_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        idempotencyKey: bookingState.idempotencyKey,
        nome,
        email,
        telefone,
        servicos,
        data,
        horario
      })
    });
    const result = await response.json().catch(() => ({}));

    if (!response.ok || !result.success) {
      if (response.status === 409) {
        bookingState.idempotencyKey = "";
        await loadBookingsForDate(data);
      }
      throw new Error(result.error || "Não foi possível confirmar o agendamento.");
    }

    const codigoAgendamento = result.codigoAgendamento;
    const profissionais = Array.isArray(result.profissionais) ? result.profissionais : [];
    const duracaoTotal = Number(result.duracaoTotal) || getSelectedDuration();
    const formattedDate = data.split("-").reverse().join("/");
    const whatsappMessage = [
      "Olá, Priscila! Acabei de realizar meu agendamento pelo site:",
      "",
      `Código: ${codigoAgendamento}`,
      `Cliente: ${nome}`,
      `Profissionais: ${profissionais.join(" e ")}`,
      `Serviços: ${servicos.join(", ")}`,
      `Data: ${formattedDate}`,
      `Horário: ${horario}`,
      `Duração estimada: ${formatDuration(duracaoTotal)}`,
      "",
      "Meu horário já foi confirmado pelo site."
    ].join("\n");
    const whatsappUrl = `https://wa.me/5521982490919?text=${encodeURIComponent(whatsappMessage)}`;

    showBookingConfirmation({
      calendarUrl: result.calendarUrl,
      whatsappUrl,
      codigoAgendamento,
      warnings: result.warnings || []
    });

    const whatsappWindow = window.open(whatsappUrl, "_blank");
    if (whatsappWindow) whatsappWindow.opener = null;
    else statusElement.textContent = "O agendamento está confirmado. O navegador bloqueou o WhatsApp; use o link abaixo.";

    bookingState.bookingsForDate.push({
      data,
      horario,
      duracaoTotal,
      categorias: getSelectedCategoryKeys(),
      status: "confirmado"
    });
    renderTimeSlots();
  } catch (error) {
    console.error("Erro ao concluir agendamento:", error);
    statusElement.textContent = error.message;
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Confirmar agendamento";
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("bookingForm");
  const dateInput = document.getElementById("bookingDate");

  renderServiceOptions();
  renderTimeSlots();
  updateServiceSummary();

  if (dateInput) {
    const today = new Date();
    const timezoneOffset = today.getTimezoneOffset() * 60000;
    dateInput.min = new Date(today.getTime() - timezoneOffset).toISOString().split("T")[0];
    dateInput.addEventListener("change", () => {
      if (dateInput.value && !isBookingDayAllowed(dateInput.value)) {
        const invalidDate = dateInput.value;
        dateInput.value = "";
        loadBookingsForDate(invalidDate);
        return;
      }
      loadBookingsForDate(dateInput.value);
    });
  }

  document.querySelectorAll("[data-next-step]").forEach((button) => {
    button.addEventListener("click", () => {
      if (!button.disabled) goToBookingStep(Number(button.dataset.nextStep));
    });
  });

  document.querySelectorAll("[data-back-step]").forEach((button) => {
    button.addEventListener("click", () => goToBookingStep(Number(button.dataset.backStep)));
  });

  if (form) form.addEventListener("submit", handleBookingSubmit);
});
