// Recipe card data from the Week 10 assignment.
const recipes = [
    {
        name: "Sweet Potato Waffles",
        tags: ["Waffles", "Sweet Potato", "Side"],
        description: "Savory waffles made with Sweet potato with a hint of Ginger",
        image: "images/sweet-potato-waffle-md.jpg",
        rating: 4
    },
    {
        name: "Escalope de Poulet a la Creme with steamed green beans (Chicken with Cream)",
        tags: ["Chicken", "Entree"],
        description: "Delicious quick and easy creamy rice dish. The mustard, mushrooms, and lemon all blend together wonderfully",
        image: "images/escalopes-de-poulet-a-la-creme.webp",
        rating: 4.5
    },
    {
        name: "Oven Roasted potato slices",
        tags: ["Potatoes", "side"],
        description: "Easy and delicious oven roasted potatoes that go great with almost anything.",
        image: "images/roasted-potatoes.webp",
        rating: 4
    },
    {
        name: "Black Beans and Rice",
        tags: ["Southwest", "entree"],
        description: "Black beans and tomatoes served over a bed of rice. Top with cheese and scoop up with tortilla chips for maximum enjoyment.",
        image: "images/black-beans-and-rice.jpg",
        rating: 3
    },
    {
        name: "Chicken Curry",
        tags: ["chicken", "entree", "Indian"],
        description: "Quick and easy Chicken curry recipe made with easy to find ingredients.",
        image: "images/chicken-curry.webp",
        rating: 5
    },
    {
        name: "Chocolate Chip Cookies",
        tags: ["dessert"],
        description: "Delicious soft chocolate chip cookies with coconut.",
        image: "images/chocolate-chip-cookies.jpg",
        rating: 5
    },
    {
        name: "Gooseberry cake with vanilla cream and crumble",
        tags: ["dessert", "German"],
        description: "This gooseberry cake with crumble is easy to follow, a bit tart and not too sweet. Made up of a cake base, filled with fresh gooseberries and vanilla cream and finished off with crumble that's flavored with vanilla. A must have recipe for gooseberry lovers!!",
        image: "images/german-gooseberry-cake.jpg",
        rating: 5
    },
    {
        name: "Apple Crisp",
        tags: ["dessert"],
        description: "This apple crisp recipe is a simple yet delicious fall dessert that's great served warm with vanilla ice cream.",
        image: "images/apple-crisp.jpg",
        rating: 4
    }
];

const searchForm = document.querySelector("#recipe-search-form");
const searchInput = document.querySelector("#recipe-search");
const searchStatus = document.querySelector("#search-status");
const recipeResults = document.querySelector("#recipe-results");

function tagsTemplate(tags) {
    return tags.map((tag) => `<span class="tag">${tag}</span>`).join("");
}

function ratingTemplate(rating) {
    let stars = "";

    for (let position = 1; position <= 5; position++) {
        if (position <= rating) {
            stars += '<span aria-hidden="true">★</span>';
        } else if (position - 0.5 === rating) {
            stars += '<span class="star-empty star-half" aria-hidden="true">☆</span>';
        } else {
            stars += '<span class="star-empty" aria-hidden="true">☆</span>';
        }
    }

    return `<span class="rating" role="img" aria-label="Rating: ${rating} out of 5 stars">
        ${stars}
    </span>`;
}

function recipeTemplate(recipe) {
    return `
        <article class="recipe">
            <img class="recipe-photo" src="${recipe.image}" alt="${recipe.name}">
            <div class="recipe-details">
                <div class="recipe-tags">${tagsTemplate(recipe.tags)}</div>
                <h2>${recipe.name}</h2>
                ${ratingTemplate(recipe.rating)}
                <p class="recipe-description">${recipe.description}</p>
            </div>
        </article>
    `;
}

function renderRecipes(recipesToShow) {
    recipeResults.innerHTML = recipesToShow.map(recipeTemplate).join("");
}

function filterRecipes(query) {
    const keywords = query.trim().toLowerCase().split(/\s+/).filter(Boolean);

    return recipes
        .filter((recipe) => {
            const fields = [recipe.name, recipe.description, ...recipe.tags]
                .map((field) => field.toLowerCase());

            return keywords.every((keyword) =>
                fields.some((field) => field.includes(keyword))
            );
        })
        .sort((first, second) => first.name.localeCompare(second.name, "en"));
}

function handleSearch(event) {
    event.preventDefault();

    const matches = filterRecipes(searchInput.value);
    renderRecipes(matches);

    const count = matches.length;
    searchStatus.classList.toggle("visually-hidden", count > 0);

    if (count === 0) {
        searchStatus.textContent = "No recipes found. Try another search.";
    } else if (count === 1) {
        searchStatus.textContent = "1 recipe found.";
    } else {
        searchStatus.textContent = `${count} recipes found.`;
    }
}

function init() {
    const randomIndex = Math.floor(Math.random() * recipes.length);
    renderRecipes([recipes[randomIndex]]);
    searchForm.addEventListener("submit", handleSearch);
}

init();