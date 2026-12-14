"use strict";

const courses = [
    {
        name: "Inglés básico",
        level: "a1-a2",
        levelLabel: "A1/A2",
        goal: "everyday",
        description: "Aprende a presentarte, hacer preguntas sencillas y comunicarte en situaciones cotidianas.",
        schedule: "Lunes y jueves",
        price: "$40 al mes o $10 a la semana"
    },
    {
        name: "Inglés intermedio",
        level: "b1-b2",
        levelLabel: "B1/B2",
        goal: "everyday",
        description: "Amplía tu vocabulario y practica cómo contar tus experiencias y explicar tus ideas en conversaciones más largas.",
        schedule: "Martes y viernes",
        price: "$40 al mes o $10 a la semana"
    },
    {
        name: "Inglés para profesionales",
        level: "professional",
        levelLabel: "Inglés para el trabajo",
        goal: "work",
        description: "Practica el inglés que necesitas para escribir correos y participar en reuniones, entrevistas y presentaciones.",
        schedule: "Miércoles y sábados",
        price: "$40 al mes o $10 a la semana"
    }
];

const whatsappNumber = "593998800265";
const filters = document.querySelector("#course-filters");
const levelFilter = document.querySelector("#level-filter");
const goalFilter = document.querySelector("#goal-filter");
const resultsStatus = document.querySelector("#results-status");
const courseResults = document.querySelector("#course-results");
const courseTemplate = document.querySelector("#course-card");

function filterCourses(level, goal) {
    return courses.filter((course) => {
        const matchesLevel = level === "all" || course.level === level;
        const matchesGoal = goal === "all" || course.goal === goal;
        return matchesLevel && matchesGoal;
    });
}

function createCourseCard(course) {
    const card = courseTemplate.content.cloneNode(true);
    card.querySelector(".course-level").textContent = course.levelLabel;
    card.querySelector(".course-name").textContent = course.name;
    card.querySelector(".course-description").textContent = course.description;
    card.querySelector(".course-schedule").textContent = course.schedule;
    card.querySelector(".course-price").textContent = course.price;

    const link = card.querySelector(".course-link");
    const message = `¡Hola! Quisiera recibir información sobre el curso de ${course.name} (${course.levelLabel}) de PlisCompany English.`;
    link.href = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
    link.setAttribute("aria-label", `Consulta por WhatsApp sobre ${course.name}`);

    return card;
}

function renderCourses(matches) {
    courseResults.replaceChildren();

    if (matches.length === 0) {
        resultsStatus.textContent = "No hay cursos para esos filtros. Cambia las opciones o selecciona «Limpiar filtros».";
        return;
    }

    resultsStatus.textContent = matches.length === 1
        ? "1 curso encontrado."
        : `${matches.length} cursos encontrados.`;

    courseResults.append(...matches.map(createCourseCard));
}

function updateCourses() {
    const matches = filterCourses(levelFilter.value, goalFilter.value);
    renderCourses(matches);
}

function clearFilters(event) {
    event.preventDefault();
    levelFilter.value = "all";
    goalFilter.value = "all";
    updateCourses();
}

filters.addEventListener("change", updateCourses);
filters.addEventListener("reset", clearFilters);
updateCourses();
