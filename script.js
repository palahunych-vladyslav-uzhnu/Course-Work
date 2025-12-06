const gameListContainer = document.getElementById('game-list'); 
const modalContainer = document.getElementById('modal-container');
const gameDetails = document.getElementById('game-details');
const closeModalBtn = document.getElementById('close-modal-btn');
const JSON_FILE_PATH = "data.json"; 

const searchInputHeader = document.querySelector('.search-input-header'); 
const catalogSection = document.getElementById('catalog');
const logo = document.querySelector('header h1'); 
const goToCatalogButtons = document.querySelectorAll('.go-to-catalog');

let allGames = []; 
let isCatalogLoaded = false; 


function calculateAverage(arr) {
    if (!arr || arr.length === 0) return 0;
    const sum = arr.filter(n => typeof n === 'number').reduce((sum, current) => current + sum, 0);
    return sum / arr.length;
}

function toggleView(showCatalog) {
    const homeSections = document.querySelectorAll('.hero-section, .about-project-section, .features-section'); 
    
    if (showCatalog) {
        homeSections.forEach(section => {
            section.style.display = 'none';
        });
        
        if (catalogSection) {
             catalogSection.classList.remove('hidden-on-home');
        }
       
        if (!isCatalogLoaded) {
            loadGames();
        }
        
    } else {
        homeSections.forEach(section => {
            section.style.display = ''; 
        });
        
        if (catalogSection) {
            catalogSection.classList.add('hidden-on-home');
        }
        
        if (searchInputHeader) {
            searchInputHeader.value = '';
        }
        if (gameListContainer) {
            gameListContainer.innerHTML = '';
        }
    }
}


function getSearchQuery() {
    return searchInputHeader?.value.trim().toLowerCase() || '';
}

function collectFilterOptions(games) {
    const options = {
        publisher: new Set(),
        developer: new Set(),
        platform: new Set(),
        genre: new Set()
    };

    games.forEach(game => {
        options.publisher.add(game.publisher);
        options.developer.add(game.developer);
        
        if (game.platforms) game.platforms.forEach(p => options.platform.add(p));
        if (game.genres) game.genres.forEach(g => options.genre.add(g));
    });

    return {
        publisher: Array.from(options.publisher).sort(),
        developer: Array.from(options.developer).sort(),
        platform: Array.from(options.platform).sort(),
        genre: Array.from(options.genre).sort()
    };
}

function generateFilterCheckboxes(options, filterId) {
    const container = document.getElementById(filterId);
    if (!container) return;

    container.innerHTML = options.map(option => `
        <label class="filter-label">
            <input type="checkbox" value="${option}" data-filter-key="${filterId.replace('filter-', '')}"> 
            ${option}
        </label>
    `).join('');
}


function getActiveFilters() {
    const filters = {};
    const filterGroups = ['publisher', 'developer', 'platform', 'genre'];

    filterGroups.forEach(key => {
        const checked = Array.from(document.querySelectorAll(`#filter-${key} input[type="checkbox"]:checked`))
                             .map(input => input.value);
        if (checked.length > 0) {
            filters[key] = checked;
        }
    });
    
    return filters;
}


function applyFiltersAndRender() {
    if (getSearchQuery() && catalogSection && catalogSection.classList.contains('hidden-on-home')) {
        toggleView(true);
    }
    
    if (!allGames.length) return; 

    const filters = getActiveFilters();
    const searchQuery = getSearchQuery();
    
    let filteredGames = allGames.filter(game => {
        
        if (searchQuery) {
            const title = game.title.toLowerCase();
            if (!title.includes(searchQuery)) {
                return false; 
            }
        }
        
        let passesAllFilters = true;
        
        if (filters.publisher && !filters.publisher.includes(game.publisher)) {
            passesAllFilters = false;
        }
        if (filters.developer && !filters.developer.includes(game.developer)) {
            passesAllFilters = false;
        }
        
        if (filters.platform) {
             const hasPlatform = game.platforms.some(p => filters.platform.includes(p));
             if (!hasPlatform) passesAllFilters = false;
        }
        if (filters.genre) {
            const hasGenre = game.genres.some(g => filters.genre.includes(g));
            if (!hasGenre) passesAllFilters = false;
        }

        return passesAllFilters;
    });

    renderGameList(filteredGames);
}


function initializeFilters(games) {
    const filterOptions = collectFilterOptions(games);
    
    generateFilterCheckboxes(filterOptions.publisher, 'filter-publisher');
    generateFilterCheckboxes(filterOptions.developer, 'filter-developer');
    generateFilterCheckboxes(filterOptions.platform, 'filter-platform');
    generateFilterCheckboxes(filterOptions.genre, 'filter-genre');

    const allFilterInputs = document.querySelectorAll('#filters-sidebar input');
    allFilterInputs.forEach(input => {
        input.addEventListener('change', applyFiltersAndRender);
    });
    
    if (searchInputHeader) {
    }
}


function accordionHandler() {
    const accordions = document.querySelectorAll('.filter-accordion');
    
    accordions.forEach(detail => {
        const content = detail.querySelector('.filter-content');
        
        if (!detail.open) {
            content.style.maxHeight = '0';
            content.style.opacity = '0';
        } else {
            content.style.maxHeight = content.scrollHeight + 'px';
            content.style.opacity = '1';
        }

        detail.addEventListener('toggle', () => {
            const isOpening = detail.open;

            if (isOpening) {
                content.style.maxHeight = content.scrollHeight + 'px';
                content.style.opacity = '1';
                
            } else {
                content.style.maxHeight = content.scrollHeight + 'px';
                
                setTimeout(() => {
                    content.style.maxHeight = '0';
                    content.style.opacity = '0';
                }, 10);
            }
        });
        
        window.addEventListener('resize', () => {
            if (detail.open) {
                content.style.maxHeight = content.scrollHeight + 'px';
            }
        });
    });
}


async function loadGames() {
    isCatalogLoaded = true; 
    
    gameListContainer.innerHTML = '<p style="grid-column: 1 / -1; color: var(--text-secondary);">Завантаження даних колекції...</p>';
    
    try {
        const response = await fetch(JSON_FILE_PATH);
        if (!response.ok) {
            throw new Error(`Помилка HTTP: статус ${response.status}. Перевірте шлях до файлу.`);
        }

        const games = await response.json();
        allGames = games; 
        renderGameList(allGames);
        initializeFilters(allGames);
        accordionHandler(); 

    } catch (error) {
        console.error("Помилка завантаження даних:", error);
        gameListContainer.innerHTML = `
            <p class="error-message" style="grid-column: 1 / -1;">
                ❌ Не вдалося завантажити дані. Перевірте файл **${JSON_FILE_PATH}**.
                <br>Деталі: ${error.message}
            </p>
        `;
    }
}


function renderGameList(games) {
    if (games.length === 0) {
        gameListContainer.innerHTML = '<p class="error-message" style="grid-column: 1 / -1;">За вашими фільтрами ігор не знайдено.</p>';
        return;
    }

    gameListContainer.innerHTML = ''; 

    games.forEach((game, index) => {
        const card = document.createElement('article'); 
        card.classList.add('game-card');
        
        card.style.animationDelay = `${index * 0.05}s`; 

        const avgRating = calculateAverage(game.critics);

        card.innerHTML = `
            <h3>${game.title} (${game.year})</h3>
            <div class="card-details">
                <p><i class="fas fa-building"></i> <strong>Розробник:</strong> ${game.developer}</p>
                <p><i class="fas fa-tags"></i> <strong>Жанри:</strong> ${game.genres.slice(0, 2).join(', ')}...</p>
                <p><i class="fas fa-desktop"></i> <strong>Платформ:</strong> ${game.platforms.length}</p>
            </div>
            
            <div class="card-footer">
                <span class="rating"><i class="fas fa-star"></i> ${avgRating.toFixed(1)}/10</span>
            </div>
        `;
        
        card.addEventListener('click', () => showGameDetails(game));

        gameListContainer.append(card);
    });
}

function showGameDetails(game) {
    
    const requirementsHTML = `
        <section class="details-section">
            <h4><i class="fas fa-microchip"></i> Системні вимоги (Об'єкт):</h4>
            <ul>
                <li><strong>RAM:</strong> ${game.requirements.ram}</li>
                <li><strong>GPU:</strong> ${game.requirements.gpu}</li>
                <li><strong>CPU:</strong> ${game.requirements.cpu}</li>
                <li><strong>Місце на диску:</strong> ${game.requirements.storage_gb} GB</li>
            </ul>
        </section>
    `;
    
    const platformsHTML = `
        <section class="details-section">
            <h4><i class="fas fa-gamepad"></i> Платформи (Масив):</h4>
            <p>${game.platforms.map(p => `<span class="tag">${p}</span>`).join(' ')}</p>
        </section>
    `;
    
    const modesHTML = `
        <section class="details-section">
            <h4><i class="fas fa-user-friends"></i> Режими гри (Масив):</h4>
            <p>${game.modes.map(m => `<span class="tag tag-mode">${m}</span>`).join(' ')}</p>
        </section>
    `;
    
    const criticsHTML = `
        <section class="details-section">
            <h4><i class="fas fa-award"></i> Оцінки критиків (Масив):</h4>
            <p>Середня оцінка: <strong>${calculateAverage(game.critics).toFixed(2)}/10</strong></p>
            <p>Детальні оцінки: ${game.critics.join(', ')}</p>
        </section>
    `;

    gameDetails.innerHTML = `
        <h2>${game.title}</h2>
        <p class="modal-info"><strong><i class="fas fa-calendar-alt"></i> Рік:</strong> ${game.year}</p>
        <p class="modal-info"><strong><i class="fas fa-globe"></i> Видавець:</strong> ${game.publisher}</p>
        
        ${modesHTML}
        ${platformsHTML}
        ${requirementsHTML}
        ${criticsHTML}
    `;

    modalContainer.classList.remove('hidden');
    closeModalBtn.focus();
}

closeModalBtn.addEventListener('click', () => {
    modalContainer.classList.add('hidden');
});

modalContainer.addEventListener('click', (e) => {
    if (e.target === modalContainer) {
        modalContainer.classList.add('hidden');
    }
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modalContainer.classList.contains('hidden')) {
        modalContainer.classList.add('hidden');
    }
});

if (logo) {
    logo.addEventListener('click', () => {
        toggleView(false); 
    });
}


goToCatalogButtons.forEach(button => {
    button.addEventListener('click', (e) => {
        e.preventDefault();
        toggleView(true); 
        if (catalogSection) {
            catalogSection.scrollIntoView({ behavior: 'smooth' }); 
        }
    });
});

document.addEventListener('DOMContentLoaded', () => {
    toggleView(false); 
    
    if (searchInputHeader) {
        searchInputHeader.addEventListener('input', () => {
            if (catalogSection && catalogSection.classList.contains('hidden-on-home')) {
                toggleView(true);
            }
            if (isCatalogLoaded) {
                 applyFiltersAndRender();
            }
        });
    }
});