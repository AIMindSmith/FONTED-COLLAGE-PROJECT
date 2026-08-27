/* ============================================
   FORGE FITNESS APP — app.js
   Personalization Engine
============================================ */

// ===========================
// STATE
// ===========================
const userData = {
    name: '',
    goal: '',
    weightTarget: 5,
    months: 3,
    muscle: ''
};

let currentStep = 1;
const TOTAL_STEPS = 5;

// ===========================
// NAVIGATION
// ===========================
function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    const el = document.getElementById(id);
    if (el) el.classList.add('active');
    window.scrollTo(0, 0);
}

function startQuiz() {
    currentStep = 1;
    showScreen('quiz');
    updateProgress();
}

function goBack() {
    if (currentStep > 1) {
        hideStep(currentStep);
        currentStep--;
        showStep(currentStep);
        updateProgress();
    } else {
        showScreen('landing');
    }
}

function nextStep(step) {
    if (!validateStep(step)) return;
    collectStep(step);
    hideStep(step);
    currentStep = step + 1;
    showStep(currentStep);
    updateProgress();
}

function hideStep(n) {
    const el = document.getElementById(`step-${n}`);
    if (el) el.classList.remove('active');
}
function showStep(n) {
    const el = document.getElementById(`step-${n}`);
    if (el) el.classList.add('active');
}

function updateProgress() {
    const pct = (currentStep / TOTAL_STEPS) * 100;
    document.getElementById('progress-bar').style.width = `${pct}%`;
    document.getElementById('step-label').textContent = `${currentStep} / ${TOTAL_STEPS}`;
}

// ===========================
// VALIDATION & COLLECTION
// ===========================
function validateStep(step) {
    if (step === 1) {
        const name = document.getElementById('name-input').value.trim();
        if (!name) { shakeInput('name-input'); return false; }
    }
    if (step === 2) {
        if (!userData.goal) { flashMessage('Please pick a goal!'); return false; }
    }
    if (step === 5) {
        if (!userData.muscle) { flashMessage('Please choose an option!'); return false; }
    }
    return true;
}

function collectStep(step) {
    if (step === 1) userData.name = document.getElementById('name-input').value.trim();
    if (step === 3) userData.weightTarget = parseInt(document.getElementById('weight-slider').value);
    if (step === 4) userData.months = parseInt(document.getElementById('months-slider').value);
    // goal and muscle are collected via selectOption
}

function selectOption(key, val, el) {
    // Deselect siblings
    const parent = el.closest('.option-grid');
    parent.querySelectorAll('.option-card').forEach(c => c.classList.remove('selected'));
    el.classList.add('selected');
    userData[key] = val;

    // Update goal step text
    if (key === 'goal') {
        const gainLoseText = (val === 'weight-loss') ? 'lose' : 'gain';
        const el2 = document.getElementById('gain-lose-text');
        if (el2) el2.textContent = gainLoseText;
    }
}

function updateSlider(type) {
    if (type === 'weight') {
        const v = document.getElementById('weight-slider').value;
        document.getElementById('weight-display').textContent = v;
    } else {
        const v = document.getElementById('months-slider').value;
        document.getElementById('months-display').textContent = v;
    }
}

// ===========================
// HELPERS
// ===========================
function shakeInput(id) {
    const el = document.getElementById(id);
    el.style.borderColor = '#FF4B4B';
    el.style.animation = 'shake 0.4s ease';
    setTimeout(() => { el.style.borderColor = ''; el.style.animation = ''; }, 600);
}

// Inject shake animation if missing
const shakeCSS = document.createElement('style');
shakeCSS.textContent = `
  @keyframes shake {
    0%,100%{transform:translateX(0)}
    20%{transform:translateX(-8px)}
    40%{transform:translateX(8px)}
    60%{transform:translateX(-6px)}
    80%{transform:translateX(6px)}
  }
`;
document.head.appendChild(shakeCSS);

function flashMessage(msg) {
    let toast = document.getElementById('toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'toast';
        toast.style.cssText = `
      position:fixed; bottom:30px; left:50%; transform:translateX(-50%);
      background:#FF4B4B; color:#fff; padding:12px 24px; border-radius:12px;
      font-family:'Space Grotesk',sans-serif; font-weight:600; font-size:0.9rem;
      z-index:9999; animation:fadeIn 0.3s ease; box-shadow: 0 8px 24px rgba(255,75,75,0.4);
    `;
        document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.style.display = 'block';
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { toast.style.display = 'none'; }, 2000);
}

// ===========================
// PLAN GENERATION
// ===========================
function generatePlan() {
    if (!validateStep(5)) return;
    collectStep(5);

    showScreen('loading');

    // Animated loading steps
    const steps = ['ls-1', 'ls-2', 'ls-3', 'ls-4'];
    const texts = ['Analyzing your goals...', 'Crafting your diet...', 'Building your workouts...', 'Personalizing your plan...'];
    let si = 0;

    function activateNextStep() {
        if (si > 0) {
            document.getElementById(steps[si - 1]).classList.add('done');
            document.getElementById(steps[si - 1]).classList.remove('active');
        }
        if (si < steps.length) {
            document.getElementById(steps[si]).classList.add('active');
            document.getElementById('loading-text').textContent = texts[si];
            si++;
            setTimeout(activateNextStep, 700);
        } else {
            setTimeout(() => {
                buildResults();
                showScreen('results');
            }, 400);
        }
    }
    activateNextStep();
}

// ===========================
// BUILD RESULTS
// ===========================
function buildResults() {
    const { name, goal, weightTarget, months, muscle } = userData;

    // Summary
    document.getElementById('name-display').textContent = name;
    const summaryStats = document.getElementById('summary-stats');
    summaryStats.innerHTML = `
    <div class="ss-item"><span class="ss-label">Goal</span><span class="ss-val">${goalLabel(goal)}</span></div>
    <div class="ss-item"><span class="ss-label">Target</span><span class="ss-val">${weightTarget} kg in ${months} mo</span></div>
    <div class="ss-item"><span class="ss-label">Muscle Building</span><span class="ss-val">${muscle === 'yes' ? '✅ Yes' : '❌ No'}</span></div>
    <div class="ss-item"><span class="ss-label">Intensity</span><span class="ss-val">${getIntensity(weightTarget, months)}</span></div>
  `;

    buildWorkoutPlan();
    buildDietPlan();
    buildTips();
}

function goalLabel(g) {
    const map = {
        'weight-gain': 'Weight Gain 📈',
        'weight-loss': 'Weight Loss 🔥',
        'maintain': 'Maintain & Tone ⚖️',
        'athletic': 'Athletic Performance 🏆'
    };
    return map[g] || g;
}

function getIntensity(kg, months) {
    const rate = kg / months;
    if (rate >= 3) return '🔥 Extreme';
    if (rate >= 2) return '💪 High';
    if (rate >= 1) return '⚡ Moderate';
    return '🌱 Steady';
}

// ===========================
// WORKOUT PLAN
// ===========================
function buildWorkoutPlan() {
    const { goal, muscle } = userData;
    const container = document.getElementById('workout-plan');
    container.innerHTML = '';

    const plans = getWorkoutPlan(goal, muscle);
    plans.forEach((day, i) => {
        const card = document.createElement('div');
        card.className = 'plan-card';
        card.style.animationDelay = `${i * 0.08}s`;
        card.innerHTML = `
      <div class="card-day">${day.label}</div>
      <div class="card-title">${day.focus}</div>
      <div class="exercise-list">
        ${day.exercises.map(e => `
          <div class="exercise-item">
            <span class="ex-name">${e.name}</span>
            <span class="ex-detail">${e.detail}</span>
          </div>
        `).join('')}
      </div>
    `;
        container.appendChild(card);
    });
}

function getWorkoutPlan(goal, muscle) {
    // Universal rest day
    const restDay = {
        label: 'Day 7 — REST',
        focus: '🧘 Active Recovery',
        exercises: [
            { name: 'Light Walk', detail: '30 min' },
            { name: 'Stretching', detail: '15 min' },
            { name: 'Foam Rolling', detail: '10 min' },
            { name: 'Meditation', detail: '10 min' }
        ]
    };

    if (goal === 'weight-gain' && muscle === 'yes') {
        return [
            {
                label: 'Day 1 — CHEST & TRICEPS', focus: '🏋️ Push Power', exercises: [
                    { name: 'Barbell Bench Press', detail: '5×5' },
                    { name: 'Incline Dumbbell Press', detail: '4×10' },
                    { name: 'Cable Flyes', detail: '3×12' },
                    { name: 'Skull Crushers', detail: '4×10' },
                    { name: 'Tricep Pushdown', detail: '3×15' }
                ]
            },
            {
                label: 'Day 2 — BACK & BICEPS', focus: '💪 Pull Strength', exercises: [
                    { name: 'Deadlift', detail: '5×5' },
                    { name: 'Pull-Ups', detail: '4×8' },
                    { name: 'Barbell Row', detail: '4×10' },
                    { name: 'Barbell Curl', detail: '3×12' },
                    { name: 'Hammer Curl', detail: '3×12' }
                ]
            },
            {
                label: 'Day 3 — LEGS', focus: '🦵 Leg Mass', exercises: [
                    { name: 'Barbell Squat', detail: '5×5' },
                    { name: 'Romanian Deadlift', detail: '4×10' },
                    { name: 'Leg Press', detail: '4×12' },
                    { name: 'Leg Curls', detail: '3×15' },
                    { name: 'Calf Raises', detail: '4×20' }
                ]
            },
            {
                label: 'Day 4 — REST', focus: '😴 Recovery', exercises: [
                    { name: 'Full Rest', detail: '—' },
                    { name: 'Sleep 8h+', detail: 'Priority' },
                    { name: 'Light Walk', detail: '20 min' }
                ]
            },
            {
                label: 'Day 5 — SHOULDERS & ABS', focus: '🎯 Deltoid Focus', exercises: [
                    { name: 'Overhead Press', detail: '4×8' },
                    { name: 'Lateral Raises', detail: '4×15' },
                    { name: 'Rear Delt Fly', detail: '3×15' },
                    { name: 'Plank', detail: '3×60s' },
                    { name: 'Cable Crunches', detail: '3×20' }
                ]
            },
            {
                label: 'Day 6 — FULL BODY', focus: '🔥 Compound Power', exercises: [
                    { name: 'Power Clean', detail: '4×5' },
                    { name: 'Dips', detail: '4×10' },
                    { name: 'Chin-Ups', detail: '4×8' },
                    { name: 'Lunges', detail: '3×12/leg' },
                    { name: 'Face Pulls', detail: '3×15' }
                ]
            },
            restDay
        ];
    }

    if (goal === 'weight-gain' && muscle === 'no') {
        return [
            {
                label: 'Day 1 — UPPER BODY', focus: '💪 Strength Foundation', exercises: [
                    { name: 'Push-Ups', detail: '4×15' },
                    { name: 'Dumbbell Row', detail: '3×12' },
                    { name: 'Shoulder Press', detail: '3×12' },
                    { name: 'Bicep Curl', detail: '3×12' }
                ]
            },
            {
                label: 'Day 2 — LOWER BODY', focus: '🦵 Leg Day', exercises: [
                    { name: 'Bodyweight Squat', detail: '4×20' },
                    { name: 'Lunges', detail: '3×15/leg' },
                    { name: 'Glute Bridges', detail: '3×20' },
                    { name: 'Calf Raises', detail: '3×25' }
                ]
            },
            {
                label: 'Day 3 — CARDIO + CORE', focus: '❤️ Endurance', exercises: [
                    { name: 'Brisk Walk/Jog', detail: '30 min' },
                    { name: 'Plank', detail: '3×45s' },
                    { name: 'Bicycle Crunches', detail: '3×20' },
                    { name: 'Mountain Climbers', detail: '3×30s' }
                ]
            },
            {
                label: 'Day 4 — REST', focus: '😴 Recovery', exercises: [
                    { name: 'Full Rest', detail: '—' },
                    { name: 'Hydrate well', detail: '3L water' }
                ]
            },
            {
                label: 'Day 5 — FULL BODY', focus: '⚡ Circuit', exercises: [
                    { name: 'Burpees', detail: '3×10' },
                    { name: 'Dumbbell Thrusters', detail: '3×12' },
                    { name: 'Renegade Row', detail: '3×10' },
                    { name: 'Jump Squats', detail: '3×15' }
                ]
            },
            {
                label: 'Day 6 — ACTIVE RECOVERY', focus: '🧘 Mobility', exercises: [
                    { name: 'Yoga Flow', detail: '30 min' },
                    { name: 'Swimming / Cycling', detail: '30 min' }
                ]
            },
            restDay
        ];
    }

    if (goal === 'weight-loss') {
        const hiit = {
            label: 'All Days — HIIT + Strength', focus: '🔥 Fat Burn Circuit',
            exercises: [
                { name: 'Jump Rope', detail: '3×3 min' },
                { name: 'Burpees', detail: '4×12' },
                { name: 'Kettlebell Swings', detail: '4×15' },
                { name: 'Box Jumps', detail: '3×10' },
                { name: 'Battle Ropes', detail: '3×30s' }
            ]
        };
        return [
            {
                label: 'Day 1 — HIIT CARDIO', focus: '🔥 Fat Burn', exercises: [
                    { name: 'Sprint Intervals', detail: '8×30s' },
                    { name: 'Jump Rope', detail: '10 min' },
                    { name: 'Burpees', detail: '4×12' },
                    { name: 'High Knees', detail: '4×30s' }
                ]
            },
            {
                label: 'Day 2 — UPPER STRENGTH', focus: '💪 Lean Muscle', exercises: [
                    { name: 'Push-Ups', detail: '4×20' },
                    { name: 'Pull-Ups', detail: '3×10' },
                    { name: 'Dumbbell Row', detail: '3×15' },
                    { name: 'Tricep Dips', detail: '3×15' }
                ]
            },
            {
                label: 'Day 3 — LOWER + CARDIO', focus: '⚡ Metabolic', exercises: [
                    { name: 'Squat Jumps', detail: '4×15' },
                    { name: 'Walking Lunges', detail: '4×20/leg' },
                    { name: 'Cycling', detail: '20 min' },
                    { name: 'Plank', detail: '3×60s' }
                ]
            },
            {
                label: 'Day 4 — ACTIVE REST', focus: '🚶 Low Impact', exercises: [
                    { name: 'Power Walk', detail: '45 min' },
                    { name: 'Stretching', detail: '20 min' }
                ]
            },
            {
                label: 'Day 5 — FULL BODY CIRCUIT', focus: '🌡️ Calorie Torch', exercises: [
                    { name: 'Renegade Row', detail: '3×12' },
                    { name: 'Dumbbell Squat Press', detail: '4×12' },
                    { name: 'Mountain Climbers', detail: '4×30s' },
                    { name: 'Russian Twists', detail: '3×20' }
                ]
            },
            {
                label: 'Day 6 — CARDIO ENDURANCE', focus: '🏃 Steady State', exercises: [
                    { name: 'Jogging', detail: '40 min' },
                    { name: 'Core Circuit', detail: '15 min' }
                ]
            },
            restDay
        ];
    }

    if (goal === 'athletic') {
        return [
            {
                label: 'Day 1 — POWER & SPEED', focus: '⚡ Explosive Training', exercises: [
                    { name: 'Power Cleans', detail: '5×3' },
                    { name: 'Box Jumps', detail: '4×6' },
                    { name: 'Sprint Drills', detail: '6×50m' },
                    { name: 'Agility Ladder', detail: '10 min' }
                ]
            },
            {
                label: 'Day 2 — STRENGTH', focus: '🏋️ Max Strength', exercises: [
                    { name: 'Squat', detail: '5×5 (heavy)' },
                    { name: 'Bench Press', detail: '5×5' },
                    { name: 'Deadlift', detail: '3×5' },
                    { name: 'Overhead Press', detail: '3×8' }
                ]
            },
            {
                label: 'Day 3 — ENDURANCE', focus: '❤️ Cardio Base', exercises: [
                    { name: 'Tempo Run', detail: '5 km' },
                    { name: 'Rowing Machine', detail: '20 min' },
                    { name: 'Sled Push', detail: '4×20m' }
                ]
            },
            {
                label: 'Day 4 — RECOVERY', focus: '🧘 Mobility', exercises: [
                    { name: 'Yoga', detail: '30 min' },
                    { name: 'Foam Rolling', detail: '15 min' },
                    { name: 'Ice Bath', detail: '10 min' }
                ]
            },
            {
                label: 'Day 5 — PLYOMETRICS', focus: '🦘 Explosiveness', exercises: [
                    { name: 'Depth Jumps', detail: '4×8' },
                    { name: 'Bounding', detail: '4×20m' },
                    { name: 'Medicine Ball Slam', detail: '4×10' },
                    { name: 'Jump Squats', detail: '4×12' }
                ]
            },
            {
                label: 'Day 6 — SKILL + CORE', focus: '🎯 Sports Specific', exercises: [
                    { name: 'Sport Practice', detail: '60 min' },
                    { name: 'Anti-Rotation Plank', detail: '3×30s' },
                    { name: 'Cable Chops', detail: '3×12' }
                ]
            },
            restDay
        ];
    }

    // Maintain & Tone
    return [
        {
            label: 'Day 1 — UPPER TONE', focus: '💪 Lean Muscle', exercises: [
                { name: 'Resistance Band Pull', detail: '3×15' },
                { name: 'Dumbbell Fly', detail: '3×12' },
                { name: 'Face Pulls', detail: '3×15' },
                { name: 'Tricep Kickbacks', detail: '3×15' }
            ]
        },
        {
            label: 'Day 2 — LOWER TONE', focus: '🦵 Shape & Define', exercises: [
                { name: 'Goblet Squat', detail: '3×15' },
                { name: 'Sumo Deadlift', detail: '3×12' },
                { name: 'Hip Thrusts', detail: '4×15' },
                { name: 'Calf Raises', detail: '3×20' }
            ]
        },
        {
            label: 'Day 3 — CARDIO', focus: '❤️ Heart Health', exercises: [
                { name: 'Cycling', detail: '30 min' },
                { name: 'Jump Rope', detail: '10 min' },
                { name: 'Core Circuit', detail: '15 min' }
            ]
        },
        {
            label: 'Day 4 — REST', focus: '😴 Recover', exercises: [
                { name: 'Stretching', detail: '20 min' },
                { name: 'Walk', detail: '20 min' }
            ]
        },
        {
            label: 'Day 5 — FULL BODY', focus: '⚡ Functional', exercises: [
                { name: 'Dumbbell Complex', detail: '4×8' },
                { name: 'Turkish Get-Up', detail: '3×5' },
                { name: 'Farmer\'s Walk', detail: '4×20m' }
            ]
        },
        {
            label: 'Day 6 — YOGA + FLEX', focus: '🧘 Mobility', exercises: [
                { name: 'Yoga Flow', detail: '40 min' },
                { name: 'Stretching', detail: '20 min' }
            ]
        },
        restDay
    ];
}

// ===========================
// DIET PLAN
// ===========================
function buildDietPlan() {
    const { goal, muscle, weightTarget, months } = userData;
    const macros = getMacros(goal, muscle, weightTarget, months);

    // Macro Bar
    const macroBar = document.getElementById('macro-bar');
    macroBar.innerHTML = `
    <div class="macro-title">Daily Macro & Calorie Targets</div>
    <div class="macro-row">
      <div class="macro-label-row"><span class="macro-name">🥩 Protein</span><span class="macro-amount">${macros.protein}g</span></div>
      <div class="macro-track"><div class="macro-fill fill-protein" style="width:${macros.pPct}%"></div></div>
    </div>
    <div class="macro-row">
      <div class="macro-label-row"><span class="macro-name">🍚 Carbohydrates</span><span class="macro-amount">${macros.carbs}g</span></div>
      <div class="macro-track"><div class="macro-fill fill-carbs" style="width:${macros.cPct}%"></div></div>
    </div>
    <div class="macro-row">
      <div class="macro-label-row"><span class="macro-name">🥑 Healthy Fats</span><span class="macro-amount">${macros.fat}g</span></div>
      <div class="macro-track"><div class="macro-fill fill-fat" style="width:${macros.fPct}%"></div></div>
    </div>
    <div class="macro-calories">
      <div class="cal-item"><div class="cal-num">${macros.calories}</div><div class="cal-lbl">Daily Calories</div></div>
      <div class="cal-item"><div class="cal-num">${macros.meals}</div><div class="cal-lbl">Meals/Day</div></div>
      <div class="cal-item"><div class="cal-num">${macros.water}L</div><div class="cal-lbl">Water/Day</div></div>
    </div>
  `;

    // Meal Plan
    const mealPlan = getDietPlan(goal, muscle);
    const container = document.getElementById('diet-plan');
    container.innerHTML = '';
    mealPlan.forEach((meal, i) => {
        const card = document.createElement('div');
        card.className = 'plan-card';
        card.style.animationDelay = `${i * 0.08}s`;
        card.innerHTML = `
      <div class="card-day">${meal.time}</div>
      <div class="card-title">${meal.name}</div>
      <div class="exercise-list">
        ${meal.foods.map(f => `
          <div class="exercise-item">
            <span class="ex-name">${f.name}</span>
            <span class="ex-detail">${f.amount}</span>
          </div>
        `).join('')}
      </div>
    `;
        container.appendChild(card);
    });
}

function getMacros(goal, muscle, kg, months) {
    const base = {
        'weight-gain': { calories: 3200, protein: 180, carbs: 400, fat: 90, meals: 6, water: 4 },
        'weight-loss': { calories: 1800, protein: 160, carbs: 180, fat: 60, meals: 5, water: 3.5 },
        'maintain': { calories: 2400, protein: 140, carbs: 280, fat: 75, meals: 4, water: 3 },
        'athletic': { calories: 3000, protein: 170, carbs: 380, fat: 80, meals: 6, water: 4.5 }
    };
    const m = base[goal] || base['maintain'];
    if (muscle === 'yes') { m.protein += 30; m.calories += 200; }

    const total = m.protein * 4 + m.carbs * 4 + m.fat * 9;
    m.pPct = Math.round((m.protein * 4 / total) * 100);
    m.cPct = Math.round((m.carbs * 4 / total) * 100);
    m.fPct = Math.round((m.fat * 9 / total) * 100);
    return m;
}

function getDietPlan(goal, muscle) {
    if (goal === 'weight-gain') {
        return [
            {
                time: 'MEAL 1 — 7:00 AM', name: '🌅 Power Breakfast', foods: [
                    { name: 'Oatmeal + Banana', amount: '200g' },
                    { name: 'Whole Eggs', amount: '3 eggs' },
                    { name: 'Whole Milk', amount: '1 glass' },
                    { name: 'Peanut Butter', amount: '2 tbsp' }
                ]
            },
            {
                time: 'MEAL 2 — 10:00 AM', name: '🥛 Mid-Morning Fuel', foods: [
                    { name: 'Protein Shake', amount: '30g protein' },
                    { name: 'Banana', amount: '1 large' },
                    { name: 'Almonds', amount: '30g' }
                ]
            },
            {
                time: 'MEAL 3 — 1:00 PM', name: '🍗 Power Lunch', foods: [
                    { name: 'Chicken Breast / Paneer', amount: '200g' },
                    { name: 'Brown Rice', amount: '1.5 cups' },
                    { name: 'Vegetables', amount: '1 cup' },
                    { name: 'Olive Oil Dressing', amount: '1 tbsp' }
                ]
            },
            {
                time: 'MEAL 4 — 4:00 PM', name: '⚡ Pre-Workout', foods: [
                    { name: 'Sweet Potato', amount: '150g' },
                    { name: 'Greek Yogurt', amount: '200g' },
                    { name: 'Dates / Raisins', amount: '5 pieces' }
                ]
            },
            {
                time: 'MEAL 5 — 7:00 PM', name: '💪 Post-Workout', foods: [
                    { name: 'Protein Shake', amount: '30g protein' },
                    { name: 'White Rice', amount: '1 cup' },
                    { name: 'Eggs / Tuna', amount: '3-4 eggs' }
                ]
            },
            {
                time: 'MEAL 6 — 10:00 PM', name: '🌙 Night Fuel', foods: [
                    { name: 'Cottage Cheese / Casein', amount: '150g' },
                    { name: 'Walnuts', amount: '20g' },
                    { name: 'Milk', amount: '1 glass' }
                ]
            }
        ];
    }

    if (goal === 'weight-loss') {
        return [
            {
                time: 'MEAL 1 — 7:30 AM', name: '🌅 Clean Breakfast', foods: [
                    { name: 'Egg Whites', amount: '4 whites' },
                    { name: 'Oatmeal (plain)', amount: '50g' },
                    { name: 'Black Coffee / Green Tea', amount: '1 cup' }
                ]
            },
            {
                time: 'MEAL 2 — 10:30 AM', name: '🥗 Light Snack', foods: [
                    { name: 'Apple / Berries', amount: '1 medium' },
                    { name: 'Greek Yogurt (0% fat)', amount: '100g' }
                ]
            },
            {
                time: 'MEAL 3 — 1:30 PM', name: '🍱 Lean Lunch', foods: [
                    { name: 'Grilled Chicken / Fish', amount: '180g' },
                    { name: 'Salad (large)', amount: '2 cups' },
                    { name: 'Quinoa', amount: '80g' }
                ]
            },
            {
                time: 'MEAL 4 — 4:30 PM', name: '⚡ Pre-Workout', foods: [
                    { name: 'Protein Shake (low cal)', amount: '25g protein' },
                    { name: 'Rice Cakes', amount: '2 pieces' }
                ]
            },
            {
                time: 'MEAL 5 — 8:00 PM', name: '🌙 Dinner', foods: [
                    { name: 'Salmon / Chicken', amount: '150g' },
                    { name: 'Steamed Veggies', amount: '2 cups' },
                    { name: 'Lentil Soup', amount: '1 bowl' }
                ]
            }
        ];
    }

    if (goal === 'athletic') {
        return [
            {
                time: 'MEAL 1 — 7:00 AM', name: '🚀 Athlete Breakfast', foods: [
                    { name: 'Oats + Berries', amount: '300g' },
                    { name: 'Eggs', amount: '4 whole' },
                    { name: 'Orange Juice', amount: '1 glass' }
                ]
            },
            {
                time: 'MEAL 2 — 10:00 AM', name: '⚡ Performance Snack', foods: [
                    { name: 'Protein Bar / Shake', amount: '30g protein' },
                    { name: 'Banana', amount: '2 medium' },
                    { name: 'Electrolyte Drink', amount: '500ml' }
                ]
            },
            {
                time: 'MEAL 3 — 1:00 PM', name: '🏆 Champion Lunch', foods: [
                    { name: 'Grilled Chicken', amount: '220g' },
                    { name: 'Pasta / Rice', amount: '150g' },
                    { name: 'Mixed Vegetables', amount: '1 cup' }
                ]
            },
            {
                time: 'MEAL 4 — 4:00 PM', name: '🎯 Pre-Training', foods: [
                    { name: 'Carb Gel / Energy Drink', amount: '45g carbs' },
                    { name: 'Dates', amount: '6 pieces' }
                ]
            },
            {
                time: 'MEAL 5 — 7:30 PM', name: '💪 Recovery Meal', foods: [
                    { name: 'Protein Shake + Milk', amount: '40g protein' },
                    { name: 'White Rice', amount: '200g' },
                    { name: 'Vegetables', amount: '1 cup' }
                ]
            },
            {
                time: 'MEAL 6 — 10:00 PM', name: '🌙 Night Recovery', foods: [
                    { name: 'Casein Protein', amount: '30g' },
                    { name: 'Almonds', amount: '20g' }
                ]
            }
        ];
    }

    // Maintain & Tone
    return [
        {
            time: 'MEAL 1 — 8:00 AM', name: '🌅 Balanced Breakfast', foods: [
                { name: 'Whole Grain Toast', amount: '2 slices' },
                { name: 'Scrambled Eggs', amount: '2 eggs' },
                { name: 'Avocado', amount: '1/2 medium' }
            ]
        },
        {
            time: 'MEAL 2 — 11:00 AM', name: '🍎 Morning Snack', foods: [
                { name: 'Mixed Nuts', amount: '30g' },
                { name: 'Fruit', amount: '1 serving' }
            ]
        },
        {
            time: 'MEAL 3 — 2:00 PM', name: '🥗 Clean Lunch', foods: [
                { name: 'Salad + Protein', amount: '180g chicken' },
                { name: 'Whole Grain Rice', amount: '100g' },
                { name: 'Olive Oil Dressing', amount: '1 tbsp' }
            ]
        },
        {
            time: 'MEAL 4 — 8:00 PM', name: '🌙 Light Dinner', foods: [
                { name: 'Salmon / Tofu', amount: '150g' },
                { name: 'Steamed Broccoli', amount: '1.5 cups' },
                { name: 'Quinoa', amount: '80g' }
            ]
        }
    ];
}

// ===========================
// TIPS
// ===========================
function buildTips() {
    const { goal, muscle } = userData;
    const tips = getTips(goal, muscle);
    const container = document.getElementById('tips-content');
    container.innerHTML = '';
    tips.forEach((tip, i) => {
        const card = document.createElement('div');
        card.className = 'tip-card';
        card.style.animationDelay = `${i * 0.1}s`;
        card.innerHTML = `
      <div class="tip-icon">${tip.icon}</div>
      <div class="tip-title">${tip.title}</div>
      <div class="tip-body">${tip.body}</div>
    `;
        container.appendChild(card);
    });
}

function getTips(goal, muscle) {
    const universal = [
        { icon: '💤', title: 'Sleep is Everything', body: 'Aim for 7–9 hours of quality sleep. Growth hormone secretion peaks during deep sleep — this is when your body actually builds muscle and burns fat.' },
        { icon: '💧', title: 'Hydrate Strategically', body: 'Drink 500ml of water first thing in the morning. Stay hydrated throughout the day. Even mild dehydration reduces performance by up to 10%.' },
        { icon: '📸', title: 'Track Your Progress', body: 'Take weekly photos in the same lighting and pose. Body composition changes are slow — photos are more motivating than the scale alone.' },
        { icon: '🧠', title: 'Mind-Muscle Connection', body: 'During every rep, consciously focus on the muscle you\'re working. Studies show this increases muscle activation by up to 23%.' }
    ];

    const goalTips = {
        'weight-gain': [
            { icon: '🍽️', title: 'Eat Before You\'re Hungry', body: 'Set meal alarms if needed. Gaining weight requires a consistent caloric surplus — don\'t rely on hunger signals which can lag behind your needs.' },
            { icon: '⬆️', title: 'Progressive Overload', body: 'Increase weights by 2.5–5kg every 1–2 weeks. Your muscles grow when they\'re forced to do more than before. Log every session.' }
        ],
        'weight-loss': [
            { icon: '🍽️', title: 'Eat Protein First', body: 'Start every meal with your protein source. Protein is most satiating and preserves muscle mass during a caloric deficit.' },
            { icon: '⏰', title: 'Consider Intermittent Fasting', body: 'A 16:8 eating window can simplify calorie management. Skip breakfast and eat in a 12 PM–8 PM window if it suits your lifestyle.' }
        ],
        'maintain': [
            { icon: '📊', title: 'Weigh Weekly, Not Daily', body: 'Body weight fluctuates 1–3kg daily due to water and food. Use weekly averages to track real trends and avoid unnecessary stress.' },
            { icon: '🔄', title: 'Cycle Your Calories', body: 'Eat slightly more on training days (+200 cal) and slightly less on rest days (-200 cal). This supports muscle and avoids fat gain.' }
        ],
        'athletic': [
            { icon: '🏃', title: 'Periodize Your Training', body: 'Alternate between strength, power, and endurance blocks every 4–6 weeks. Periodization prevents plateaus and reduces injury risk.' },
            { icon: '🔋', title: 'Carb Timing Matters', body: 'Consume 30–60g of fast carbs within 30 minutes post-workout. This replenishes glycogen and accelerates recovery for tomorrow\'s session.' }
        ]
    };

    const muscleTip = muscle === 'yes'
        ? [{ icon: '💊', title: 'Supplement Smartly', body: 'Creatine monohydrate (5g/day) is the most researched supplement for strength and muscle gains. Whey protein helps hit your daily protein targets conveniently.' }]
        : [];

    return [...(goalTips[goal] || []), ...muscleTip, ...universal];
}

// ===========================
// TAB SWITCHING
// ===========================
function switchTab(name) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

    document.getElementById(`tab-${name}`).classList.add('active');

    if (name === 'workout') document.getElementById('tab-content-workout').classList.add('active');
    if (name === 'diet') document.getElementById('tab-content-diet').classList.add('active');
    if (name === 'tips') document.getElementById('tab-tips-content').classList.add('active');
}

// ===========================
// RESTART
// ===========================
function restart() {
    userData.name = '';
    userData.goal = '';
    userData.weightTarget = 5;
    userData.months = 3;
    userData.muscle = '';

    // Reset sliders
    document.getElementById('weight-slider').value = 5;
    document.getElementById('weight-display').textContent = '5';
    document.getElementById('months-slider').value = 3;
    document.getElementById('months-display').textContent = '3';

    // Reset inputs
    document.getElementById('name-input').value = '';

    // Reset option cards
    document.querySelectorAll('.option-card').forEach(c => c.classList.remove('selected'));

    // Reset quiz steps
    currentStep = 1;
    document.querySelectorAll('.quiz-step').forEach(s => s.classList.remove('active'));
    document.getElementById('step-1').classList.add('active');

    showScreen('landing');
}

// ===========================
// INIT
// ===========================
document.addEventListener('DOMContentLoaded', () => {
    showScreen('landing');

    // Allow Enter key to proceed in text input
    document.getElementById('name-input').addEventListener('keydown', e => {
        if (e.key === 'Enter') nextStep(1);
    });
});
