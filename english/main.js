"use strict";

const courses = [
    {
        name: "Beginner English",
        level: "a1-a2",
        levelLabel: "A1/A2",
        goal: "everyday",
        description: "Practice introducing yourself, asking simple questions, and communicating in everyday situations.",
        schedule: "Mondays and Thursdays",
        price: "$40 per month or $10 per week"
    },
    {
        name: "Intermediate English",
        level: "b1-b2",
        levelLabel: "B1/B2",
        goal: "everyday",
        description: "Build your vocabulary, talk about your experiences, and explain your ideas in longer conversations.",
        schedule: "Tuesdays and Fridays",
        price: "$40 per month or $10 per week"
    },
    {
        name: "English for Professionals",
        level: "professional",
        levelLabel: "Workplace English",
        goal: "work",
        description: "Practice the English you need for emails, meetings, interviews, and presentations.",
        schedule: "Wednesdays and Saturdays",
        price: "$40 per month or $10 per week"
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
    const message = `Hello! I'd like to learn more about ${course.name} (${course.levelLabel}) at PlisCompany English.`;
    link.href = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
    link.setAttribute("aria-label", `Ask on WhatsApp about ${course.name}`);

    return card;
}

function renderCourses(matches) {
    courseResults.replaceChildren();

    if (matches.length === 0) {
        resultsStatus.textContent = "No courses match those filters. Change your selections or choose Clear filters.";
        return;
    }

    resultsStatus.textContent = matches.length === 1
        ? "1 course found."
        : `${matches.length} courses found.`;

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
