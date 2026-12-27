// Gavin's Applications Directory & Mobile-Oriented Adaptive DMV Engine
document.addEventListener('DOMContentLoaded', () => {
    // --- State Initialization ---
    const allQuestions = typeof QUESTIONS !== 'undefined' ? QUESTIONS : [];
    const appsDirectory = typeof APPS_DIRECTORY !== 'undefined' ? APPS_DIRECTORY : [];
    const appSections = typeof APP_SECTIONS !== 'undefined' ? APP_SECTIONS : [];
    const validSectionIds = new Set(['all', ...appSections.map(s => s.id)]);
    
    // Initialize Adaptive Recommendation Engine
    const adaptiveEngine = typeof AdaptiveRecommendationEngine !== 'undefined'
        ? new AdaptiveRecommendationEngine(allQuestions)
        : null;

    let currentIndex = 0;
    let currentAppView = 'directory'; // 'directory' | 'dmv'
    let currentDmvSubView = 'question'; // 'question' | 'feedback'
    let activeSection = 'all'; // 'all' | 'games' | 'educational' | 'businesses'

    // Load persisted state
    let answers = {};

    try {
        const storedAnswers = localStorage.getItem('dmv-q-answers');
        if (storedAnswers) answers = JSON.parse(storedAnswers);
        const savedLastId = localStorage.getItem('dmv-q-last-id');
        if (savedLastId) {
            const foundIdx = allQuestions.findIndex(q => q.id === parseInt(savedLastId, 10));
            if (foundIdx !== -1) currentIndex = foundIdx;
        }
    } catch (e) {
        console.error('Error loading saved state', e);
    }

    // Register and Force-Update Service Worker
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistrations().then(registrations => {
            for (let reg of registrations) {
                reg.update();
            }
        });
        navigator.serviceWorker.register('./sw.js?v=20261227_v1').then(reg => {
            reg.update();
        }).catch(err => console.log('SW failed:', err));
    }

    // --- Theme Management ---
    const initTheme = () => {
        const savedTheme = localStorage.getItem('dmv-theme');
        const themeBtn = document.getElementById('theme-toggle');
        if (savedTheme) {
            document.documentElement.setAttribute('data-theme', savedTheme);
            if (themeBtn) themeBtn.textContent = savedTheme === 'dark' ? '☀️' : '🌙';
        } else {
            const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
            if (themeBtn) themeBtn.textContent = prefersDark ? '☀️' : '🌙';
        }
    };

    const toggleTheme = () => {
        const current = document.documentElement.getAttribute('data-theme');
        const isDark = current === 'dark' || (!current && window.matchMedia('(prefers-color-scheme: dark)').matches);
        const newTheme = isDark ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('dmv-theme', newTheme);
        const themeBtn = document.getElementById('theme-toggle');
        if (themeBtn) themeBtn.textContent = newTheme === 'dark' ? '☀️' : '🌙';
    };

    document.getElementById('theme-toggle')?.addEventListener('click', toggleTheme);
    initTheme();

    // --- Top Section Selector Helpers ---
    const updateSectionTabsUI = () => {
        const tabs = document.querySelectorAll('#section-selector .section-tab');
        tabs.forEach(tab => {
            const secId = tab.dataset.section;
            const isActive = secId === activeSection;
            tab.classList.toggle('active', isActive);
            tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
        });
    };

    const initSectionTabCounts = () => {
        const tabs = document.querySelectorAll('#section-selector .section-tab');
        tabs.forEach(tab => {
            const secId = tab.dataset.section;
            const count = secId === 'all'
                ? appsDirectory.length
                : appsDirectory.filter(app => app.section === secId).length;

            if (count > 0) {
                let badge = tab.querySelector('.tab-count');
                if (!badge) {
                    badge = document.createElement('span');
                    badge.className = 'tab-count';
                    tab.appendChild(badge);
                }
                badge.textContent = count;
            }
        });
    };

    const setActiveSection = (sectionId, updateHash = true) => {
        const nextSection = validSectionIds.has(sectionId) ? sectionId : 'all';
        activeSection = nextSection;
        updateSectionTabsUI();

        if (currentAppView !== 'directory') {
            switchAppView('directory', false);
        } else {
            renderDirectory();
        }

        if (updateHash) {
            const nextHash = activeSection === 'all' ? 'directory' : activeSection;
            if (window.location.hash !== `#${nextHash}`) {
                window.location.hash = nextHash;
            }
        }

        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // --- Top-Level View Routing (Directory vs DMV) ---
    const switchAppView = (targetView, updateHash = true) => {
        currentAppView = targetView;
        const dirView = document.getElementById('view-directory');
        const dmvView = document.getElementById('view-dmv');
        const globalNavbar = document.getElementById('global-navbar');

        if (targetView === 'directory') {
            if (dirView) dirView.style.display = 'block';
            if (dmvView) dmvView.style.display = 'none';
            if (globalNavbar) globalNavbar.style.display = 'block';

            if (updateHash) {
                const targetHash = activeSection === 'all' ? 'directory' : activeSection;
                if (window.location.hash !== `#${targetHash}`) {
                    window.location.hash = targetHash;
                }
            }
            updateSectionTabsUI();
            renderDirectory();
        } else {
            if (dirView) dirView.style.display = 'none';
            if (dmvView) dmvView.style.display = 'block';
            // Hide the global header completely for distraction-free mobile screen
            if (globalNavbar) globalNavbar.style.display = 'none';

            if (updateHash && window.location.hash !== '#dmv') {
                window.location.hash = 'dmv';
            }
            
            // Check if current question was already answered -> show feedback screen, else question screen
            const currentQ = allQuestions[currentIndex];
            if (currentQ && answers[currentQ.id]) {
                const ans = answers[currentQ.id];
                showFeedbackScreen(currentQ, ans.selectedIndex, ans.isCorrect);
            } else {
                switchDmvSubView('question');
                renderCurrentQuestion();
            }
        }

        window.scrollTo({ top: 0, behavior: 'instant' });
    };

    // --- DMV Subview Routing (Question Screen vs Feedback Screen) ---
    const switchDmvSubView = (subView) => {
        currentDmvSubView = subView;
        const qScreen = document.getElementById('dmv-screen-question');
        const fbScreen = document.getElementById('dmv-screen-feedback');

        if (subView === 'question') {
            if (qScreen) qScreen.style.display = 'block';
            if (fbScreen) fbScreen.style.display = 'none';
        } else {
            if (qScreen) qScreen.style.display = 'none';
            if (fbScreen) fbScreen.style.display = 'block';
        }

        window.scrollTo({ top: 0, behavior: 'instant' });
    };

    // --- Render Directory Page (Sectioned by Games, Educational, Businesses) ---
    const renderAppCardHtml = (app) => {
        let statusClass = 'app-status-live';
        if (app.statusType === 'active') statusClass = 'app-status-active';
        else if (app.statusType === 'soon') statusClass = 'app-status-soon';

        const tagsHtml = app.tags.map(t => `<span class="tag">${t}</span>`).join(' ');

        let ctaText = app.ctaLabel || 'Coming Soon';
        if (!app.ctaLabel) {
            if (app.actionType === 'internal') ctaText = 'Open App →';
            else if (app.actionType === 'page') ctaText = app.section === 'games' ? 'Play Game →' : 'Open →';
            else if (app.actionType === 'external') ctaText = 'Visit ↗';
        }

        const liveDot = app.statusType === 'live' ? '<span class="live-dot"></span>' : '';

        return `
            <div class="app-card" data-id="${app.id}" data-action="${app.actionType}" data-url="${app.actionUrl}">
                <div class="app-card-header">
                    <span class="app-card-icon">${app.icon}</span>
                    <span class="app-status-badge ${statusClass}">${liveDot}${app.status}</span>
                </div>
                <h3 class="app-card-title">${app.title}</h3>
                <p class="app-card-desc">${app.description}</p>
                <div class="app-tags" style="margin-bottom:14px;">${tagsHtml}</div>
                <div class="app-card-footer">
                    <span class="app-card-category">${app.category}</span>
                    <span class="app-card-cta">${ctaText}</span>
                </div>
            </div>
        `;
    };

    const renderDirectory = (searchQueryOverride) => {
        const container = document.getElementById('sections-container');
        const featuredSection = document.getElementById('featured-section');
        const searchInput = document.getElementById('dir-search-input');
        if (!container) return;

        const rawQuery = typeof searchQueryOverride === 'string'
            ? searchQueryOverride
            : (searchInput ? searchInput.value : '');
        const query = rawQuery.toLowerCase().trim();
        const isSearching = query.length > 0;

        // Show Featured banner only on the "All" overview when not actively searching
        if (featuredSection) {
            featuredSection.style.display = (activeSection === 'all' && !isSearching) ? 'block' : 'none';
        }

        const matchesSearch = (app) => {
            if (!isSearching) return true;
            return (
                app.title.toLowerCase().includes(query) ||
                app.description.toLowerCase().includes(query) ||
                app.tagline.toLowerCase().includes(query) ||
                app.category.toLowerCase().includes(query) ||
                app.section.toLowerCase().includes(query) ||
                app.tags.some(t => t.toLowerCase().includes(query))
            );
        };

        const visibleSections = activeSection === 'all'
            ? appSections
            : appSections.filter(s => s.id === activeSection);

        let html = '';
        let totalRenderedCards = 0;

        visibleSections.forEach(section => {
            const sectionApps = appsDirectory.filter(app => app.section === section.id && matchesSearch(app));
            totalRenderedCards += sectionApps.length;

            // While searching in "All" view, omit sections with 0 search matches
            if (isSearching && activeSection === 'all' && sectionApps.length === 0) {
                return;
            }

            const countLabel = sectionApps.length > 0
                ? `${sectionApps.length} ${sectionApps.length === 1 ? 'App' : 'Apps'}`
                : 'Coming Soon';
            const countClass = sectionApps.length > 0 ? 'apps-count' : 'apps-count apps-count-soon';

            let bodyHtml = '';
            if (sectionApps.length > 0) {
                bodyHtml = `<div class="apps-grid">${sectionApps.map(renderAppCardHtml).join('')}</div>`;
            } else if (isSearching) {
                bodyHtml = `
                    <div class="section-empty-card">
                        <div class="section-empty-icon">🔍</div>
                        <div class="section-empty-title">No matches in ${section.title}</div>
                        <p class="section-empty-text">Try a different search term or check all sections.</p>
                        <div class="section-empty-actions">
                            <button type="button" class="btn-secondary-pill" id="btn-search-all-sections">Search All Sections</button>
                        </div>
                    </div>
                `;
            } else {
                bodyHtml = `
                    <div class="section-empty-card">
                        <div class="section-empty-icon">${section.emptyIcon}</div>
                        <div class="section-empty-title">${section.emptyTitle}</div>
                        <p class="section-empty-text">${section.emptyText}</p>
                    </div>
                `;
            }

            html += `
                <section class="directory-section" id="section-${section.id}" data-section-id="${section.id}">
                    <div class="section-header-row">
                        <div class="section-title-group">
                            <h2><span>${section.icon}</span> ${section.title}</h2>
                            <p class="section-subtitle">${section.subtitle}</p>
                        </div>
                        <span class="${countClass}">${countLabel}</span>
                    </div>
                    ${bodyHtml}
                </section>
            `;
        });

        if (isSearching && totalRenderedCards === 0 && activeSection === 'all') {
            html = `
                <div class="section-empty-card">
                    <div class="section-empty-icon">🔍</div>
                    <div class="section-empty-title">No matching projects found</div>
                    <p class="section-empty-text">No games, educational apps, or businesses matched "${rawQuery.replace(/</g, '&lt;')}". </p>
                    <div class="section-empty-actions">
                        <button type="button" class="btn-secondary-pill" id="btn-clear-search">Clear Search</button>
                    </div>
                </div>
            `;
        }

        container.innerHTML = html;

        container.querySelectorAll('.app-card').forEach(card => {
            card.addEventListener('click', () => {
                const action = card.dataset.action;
                const url = card.dataset.url;
                if (action === 'internal') {
                    switchAppView('dmv');
                } else if (action === 'page' && url && url !== '#') {
                    window.location.href = url;
                } else if (action === 'external' && url && url !== '#') {
                    window.open(url, '_blank', 'noopener');
                }
            });
        });

        container.querySelector('#btn-search-all-sections')?.addEventListener('click', () => {
            setActiveSection('all');
        });

        container.querySelector('#btn-clear-search')?.addEventListener('click', () => {
            if (searchInput) searchInput.value = '';
            renderDirectory('');
        });
    };

    // --- State Persistence ---
    const saveState = () => {
        try {
            localStorage.setItem('dmv-q-answers', JSON.stringify(answers));
            const currentQ = allQuestions[currentIndex];
            if (currentQ) {
                localStorage.setItem('dmv-q-last-id', currentQ.id.toString());
            }
        } catch (e) {
            console.error('Error saving state', e);
        }
    };

    // --- Live Accuracy Calculation ---
    const updateAccuracyDisplay = () => {
        let pct = 100;
        let correctCount = 0;
        let totalCount = 0;

        if (adaptiveEngine) {
            const stats = adaptiveEngine.getAccuracyStats();
            pct = stats.percentage;
            correctCount = stats.correct;
            totalCount = stats.total;
        } else {
            totalCount = Object.keys(answers).length;
            correctCount = Object.values(answers).filter(a => a.isCorrect).length;
            pct = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 100;
        }
        
        const pctEl = document.getElementById('accuracy-percentage');
        const fracEl = document.getElementById('accuracy-fraction');
        const fbPctEl = document.getElementById('fb-accuracy-pct');

        if (pctEl) {
            pctEl.textContent = `${pct}%`;
            pctEl.style.color = pct >= 80 ? 'var(--orange)' : 'var(--red)';
        }
        if (fracEl) fracEl.textContent = `(${correctCount}/${totalCount})`;
        if (fbPctEl) fbPctEl.textContent = `${pct}%`;
    };

    // --- Render Compact Question View (Screen 1) ---
    const renderCurrentQuestion = () => {
        const question = allQuestions[currentIndex];
        const numBadge = document.getElementById('q-number-badge');
        const illuBox = document.getElementById('q-illustration');
        const titleEl = document.getElementById('q-text');
        const optionsEl = document.getElementById('q-options');
        const adaptiveTag = document.getElementById('q-adaptive-tag');
        const card = document.querySelector('.compact-question-box');

        if (!question) return;

        // Reset any fly up or crumble animations from previous question
        if (card) {
            card.classList.remove('fx-fly-up-card');
        }

        // Progress counter
        if (numBadge) numBadge.textContent = `#${question.id} / 120`;

        // Live Accuracy
        updateAccuracyDisplay();

        // Adaptive Badge (Focus Question / Reddit Top Missed)
        if (adaptiveTag && adaptiveEngine) {
            const info = adaptiveEngine.getQuestionBadgeInfo(question.id);
            if (info.label) {
                adaptiveTag.textContent = info.label;
                adaptiveTag.className = `adaptive-badge ${info.type}`;
                adaptiveTag.style.display = 'inline-flex';
            } else {
                adaptiveTag.style.display = 'none';
            }
        }

        // Vector Visual Illustration (No Giveaway Text)
        if (illuBox && window.Illustrations) {
            illuBox.innerHTML = window.Illustrations.get(question);
        }

        // Question Title
        if (titleEl) titleEl.textContent = question.text;

        // 4 Options
        if (optionsEl) {
            optionsEl.innerHTML = '';
            question.options.forEach((opt, optIdx) => {
                const btn = document.createElement('button');
                btn.className = 'option-btn';
                btn.dataset.index = optIdx;

                btn.innerHTML = `
                    <span class="opt-key">${optIdx + 1}</span>
                    <span class="opt-text">${opt}</span>
                `;
                optionsEl.appendChild(btn);
            });
        }

        // Update Prev button disabled
        const prevBtn = document.getElementById('btn-prev-q');
        if (prevBtn) prevBtn.disabled = currentIndex <= 0;

        saveState();
    };

    // --- Show Dedicated Feedback Screen (Screen 2) ---
    const showFeedbackScreen = (question, userSelectedIdx, isCorrect) => {
        const fbScreen = document.getElementById('dmv-screen-feedback');
        const fbProgress = document.getElementById('fb-q-progress');
        const fbBanner = document.getElementById('fb-status-banner');
        const fbIcon = document.getElementById('fb-hero-icon');
        const fbTitle = document.getElementById('fb-hero-title');
        const fbSubtitle = document.getElementById('fb-hero-subtitle');
        const fbQText = document.getElementById('fb-question-text');
        const fbUserRow = document.getElementById('fb-user-choice-row');
        const fbUserText = document.getElementById('fb-user-choice-text');
        const fbCorrectRow = document.getElementById('fb-correct-choice-row');
        const fbCorrectText = document.getElementById('fb-correct-choice-text');
        const fbExpText = document.getElementById('fb-explanation-text');
        const fbRedditTip = document.getElementById('fb-reddit-tip');

        if (!question) return;

        // Header Progress
        if (fbProgress) fbProgress.textContent = `Question #${question.id} (of 120)`;
        updateAccuracyDisplay();

        // Banner Status
        if (fbBanner) {
            if (isCorrect) {
                fbBanner.className = 'compact-status-banner fb-hero-correct';
                if (fbIcon) fbIcon.textContent = '🎉';
                if (fbTitle) fbTitle.textContent = 'Correct!';
                if (fbSubtitle) fbSubtitle.textContent = 'California DMV Rule Mastered';
            } else {
                fbBanner.className = 'compact-status-banner fb-hero-wrong';
                if (fbIcon) fbIcon.textContent = '❌';
                if (fbTitle) fbTitle.textContent = 'Incorrect';
                if (fbSubtitle) fbSubtitle.textContent = 'Review the handbook rule below:';
            }
        }

        // Question text
        if (fbQText) fbQText.textContent = question.text;

        // User Selected Answer
        if (fbUserRow && fbUserText) {
            const userChoiceText = question.options[userSelectedIdx] || 'None';
            fbUserText.innerHTML = `<span class="fb-opt-box ${isCorrect ? 'box-correct' : 'box-wrong'}">${userSelectedIdx + 1}</span><span class="fb-opt-text-val">${userChoiceText}</span>`;
            fbUserRow.className = `compact-choice-row ${isCorrect ? 'user-correct' : 'user-wrong'}`;
        }

        // Correct Answer (shown if wrong)
        if (fbCorrectRow && fbCorrectText) {
            if (!isCorrect) {
                const correctChoiceText = question.options[question.correctIndex];
                fbCorrectText.innerHTML = `<span class="fb-opt-box box-correct">${question.correctIndex + 1}</span><span class="fb-opt-text-val">${correctChoiceText}</span>`;
                fbCorrectRow.style.display = 'flex';
            } else {
                fbCorrectRow.style.display = 'none';
            }
        }

        // Explanation
        if (fbExpText) fbExpText.textContent = question.explanation;

        // Reddit Community Insight
        if (fbRedditTip && adaptiveEngine) {
            const badgeInfo = adaptiveEngine.getQuestionBadgeInfo(question.id);
            if (badgeInfo.tip) {
                fbRedditTip.innerHTML = `<strong>⚠️ Community Insight:</strong> ${badgeInfo.tip}`;
                fbRedditTip.style.display = 'block';
            } else {
                fbRedditTip.style.display = 'none';
            }
        }

        // Switch to the dedicated Feedback View
        switchDmvSubView('feedback');
    };

    // --- Option Selection Handler (Triggers 4-Corner Sparks & Auto-Switches Screen) ---
    const handleSelectOption = (optIdx, targetButton = null) => {
        const question = allQuestions[currentIndex];
        if (!question) return;

        const isCorrect = optIdx === question.correctIndex;
        answers[question.id] = {
            selectedIndex: optIdx,
            isCorrect: isCorrect,
            date: Date.now()
        };

        // Record into Adaptive Engine
        if (adaptiveEngine) {
            adaptiveEngine.recordAttempt(question.id, isCorrect);
        }

        saveState();

        // 🎆 1. Launch 4-Corner Mega Spark Fireworks & Sound Animations
        const btn = targetButton || document.querySelector(`.compact-options-grid .option-btn[data-index="${optIdx}"]`);
        if (btn && window.RadicalFX) {
            if (isCorrect) {
                btn.classList.add('correct');
                window.RadicalFX.celebrateCorrect(btn);
            } else {
                btn.classList.add('incorrect');
                window.RadicalFX.celebrateWrong(btn);
            }
        }

        // 🚀 2. Automatically navigate to the Feedback Screen after animation burst
        setTimeout(() => {
            showFeedbackScreen(question, optIdx, isCorrect);
        }, isCorrect ? 480 : 550);
    };

    // --- Next Question Handler ---
    const nextQuestion = () => {
        if (allQuestions.length === 0) return;
        const currentQ = allQuestions[currentIndex];
        
        if (adaptiveEngine) {
            // Adaptive algorithm surfaces questions you got wrong most + Reddit high-yield questions
            const nextQ = adaptiveEngine.getNextRecommendedQuestion(currentQ ? currentQ.id : null);
            if (nextQ) {
                const foundIdx = allQuestions.findIndex(q => q.id === nextQ.id);
                if (foundIdx !== -1) {
                    currentIndex = foundIdx;
                    switchDmvSubView('question');
                    renderCurrentQuestion();
                    return;
                }
            }
        }

        if (currentIndex < allQuestions.length - 1) {
            currentIndex++;
        } else {
            currentIndex = 0;
        }

        switchDmvSubView('question');
        renderCurrentQuestion();
    };

    const prevQuestion = () => {
        if (allQuestions.length === 0) return;
        if (currentIndex > 0) {
            currentIndex--;
        } else {
            currentIndex = allQuestions.length - 1;
        }
        switchDmvSubView('question');
        renderCurrentQuestion();
    };

    const resetCurrentAnswer = () => {
        const q = allQuestions[currentIndex];
        if (!q) return;
        delete answers[q.id];
        saveState();
        switchDmvSubView('question');
        renderCurrentQuestion();
    };

    // --- Global Event Listeners ---
    document.getElementById('brand-home')?.addEventListener('click', () => {
        const searchInput = document.getElementById('dir-search-input');
        if (searchInput) searchInput.value = '';
        setActiveSection('all');
    });

    document.getElementById('section-selector')?.addEventListener('click', (e) => {
        const tab = e.target.closest('.section-tab');
        if (tab && tab.dataset.section) {
            setActiveSection(tab.dataset.section);
        }
    });

    document.getElementById('btn-back-to-directory')?.addEventListener('click', () => switchAppView('directory'));
    document.getElementById('footer-dmv-link')?.addEventListener('click', (e) => {
        e.preventDefault();
        switchAppView('dmv');
    });

    const featuredQuickCreate = document.getElementById('featured-quick-create-card');
    if (featuredQuickCreate) {
        const launchQuickCreate = () => {
            window.location.href = '/quick-create/';
        };
        featuredQuickCreate.addEventListener('click', launchQuickCreate);
        featuredQuickCreate.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                launchQuickCreate();
            }
        });
    }

    document.getElementById('dir-search-input')?.addEventListener('input', (e) => {
        renderDirectory(e.target.value);
    });

    // Question options click (Instant Answer)
    document.getElementById('q-options')?.addEventListener('click', (e) => {
        const btn = e.target.closest('.option-btn');
        if (btn) {
            const optIdx = parseInt(btn.dataset.index, 10);
            handleSelectOption(optIdx, btn);
        }
    });

    document.getElementById('btn-prev-q')?.addEventListener('click', prevQuestion);
    document.getElementById('btn-skip-q')?.addEventListener('click', nextQuestion);

    // Feedback Screen Buttons
    document.getElementById('btn-next-from-feedback')?.addEventListener('click', nextQuestion);
    document.getElementById('btn-retry-from-feedback')?.addEventListener('click', resetCurrentAnswer);
    document.getElementById('btn-feedback-back-to-q')?.addEventListener('click', () => {
        switchDmvSubView('question');
    });

    // --- Keyboard Navigation ---
    document.addEventListener('keydown', (e) => {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

        if (currentAppView === 'dmv') {
            if (currentDmvSubView === 'question') {
                if (['1', '2', '3', '4'].includes(e.key)) {
                    const optIdx = parseInt(e.key, 10) - 1;
                    handleSelectOption(optIdx);
                    e.preventDefault();
                }
                else if (['a', 'b', 'c', 'd', 'A', 'B', 'C', 'D'].includes(e.key)) {
                    const keyMap = { 'a': 0, 'b': 1, 'c': 2, 'd': 3, 'A': 0, 'B': 1, 'C': 2, 'D': 3 };
                    const optIdx = keyMap[e.key];
                    if (typeof optIdx === 'number') {
                        handleSelectOption(optIdx);
                        e.preventDefault();
                    }
                }
                else if (e.key === 'ArrowLeft' || e.key === 'p' || e.key === 'P') {
                    prevQuestion();
                    e.preventDefault();
                }
                else if (e.key === 'Escape') {
                    switchAppView('directory');
                    e.preventDefault();
                }
            } else if (currentDmvSubView === 'feedback') {
                // On feedback screen, Enter / Space / ArrowRight instantly advances to next question!
                if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
                    nextQuestion();
                    e.preventDefault();
                } else if (e.key === 'r' || e.key === 'R') {
                    resetCurrentAnswer();
                    e.preventDefault();
                } else if (e.key === 'ArrowLeft' || e.key === 'Escape') {
                    switchDmvSubView('question');
                    e.preventDefault();
                }
            }
        }
    });

    // --- Route Handling (Initial + Hash Navigation) ---
    const applyRouteFromLocation = () => {
        const rawHash = window.location.hash.replace(/^#/, '').toLowerCase();
        if (rawHash === 'dmv' || window.location.pathname.includes('/dmv')) {
            switchAppView('dmv', false);
            return;
        }
        if (validSectionIds.has(rawHash)) {
            activeSection = rawHash;
        } else {
            activeSection = 'all';
        }
        switchAppView('directory', false);
    };

    window.addEventListener('hashchange', applyRouteFromLocation);

    initSectionTabCounts();
    applyRouteFromLocation();
});
