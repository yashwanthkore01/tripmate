
import { useEffect, useMemo, useState } from "react";
import "./App.css";
import Auth from "./Auth";
import { supabase } from "./supabaseClient";

const sampleTravelers = [
  { id: 1, name: "Aarav Sharma", age: 24, city: "Hyderabad", destination: "Goa", dates: "Nov 12–16", budget: 8000, interests: ["Beaches", "Food"], bio: "Beach sunsets, local cafés and exploring hidden spots.", emoji: "🏖️" },
  { id: 2, name: "Priya Reddy", age: 23, city: "Bengaluru", destination: "Manali", dates: "Nov 18–23", budget: 12000, interests: ["Adventure", "Nature"], bio: "Mountain lover who enjoys treks and photography.", emoji: "🏔️" },
  { id: 3, name: "Rahul Verma", age: 25, city: "Hyderabad", destination: "Jaipur", dates: "Nov 14–17", budget: 6000, interests: ["Culture", "Food"], bio: "History, local food and discovering old streets.", emoji: "🏰" },
  { id: 4, name: "Sneha Nair", age: 22, city: "Chennai", destination: "Kerala", dates: "Nov 20–25", budget: 10000, interests: ["Nature", "Photography"], bio: "Backwaters, green landscapes and peaceful stays.", emoji: "🌴" },
  { id: 5, name: "Karthik Rao", age: 24, city: "Hyderabad", destination: "Goa", dates: "Nov 12–16", budget: 9000, interests: ["Beaches", "Adventure"], bio: "Looking for friendly people and fun adventures.", emoji: "🌊" },
  { id: 6, name: "Ananya Das", age: 23, city: "Pune", destination: "Coorg", dates: "Nov 16–19", budget: 7000, interests: ["Nature", "Photography"], bio: "Coffee plantations, waterfalls and road trips.", emoji: "🌿" },
  { id: 7, name: "Vikram Singh", age: 26, city: "Mumbai", destination: "Goa", dates: "Nov 12–16", budget: 7500, interests: ["Beaches", "Food", "Adventure"], bio: "Road trips, beach volleyball and great food.", emoji: "🚗" },
  { id: 8, name: "Meera Iyer", age: 24, city: "Bengaluru", destination: "Manali", dates: "Nov 18–23", budget: 11000, interests: ["Adventure", "Photography"], bio: "Let's explore mountain trails and capture memories.", emoji: "📸" },
];

const emptyProfile = {
  name: "",
  age: "24",
  city: "Hyderabad",
  destination: "Goa",
  dates: "Nov 12–16",
  budget: "8000",
  interests: ["Beaches", "Food"],
  bio: "",
};

const interestOptions = [
  "Beaches",
  "Adventure",
  "Nature",
  "Food",
  "Culture",
  "Photography",
];

function getScore(me, person) {
  let score = 0;

  if (me.destination === person.destination) score += 40;

  const myBudget = Number(me.budget);
  const theirBudget = Number(person.budget);
  const difference =
    Math.abs(myBudget - theirBudget) / Math.max(myBudget, theirBudget, 1);

  score += difference <= 0.1 ? 25 : difference <= 0.25 ? 20 : difference <= 0.4 ? 12 : 0;

  const sharedInterests = me.interests.filter((interest) =>
    person.interests.includes(interest)
  );

  score += Math.min(sharedInterests.length * 10, 20);

  if (me.dates === person.dates) score += 15;

  return Math.min(score, 100);
}

function App() {
  const [profile, setProfile] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("tripmate-profile")) || emptyProfile;
    } catch {
      return emptyProfile;
    }
  });

  const [savedIds, setSavedIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("tripmate-saved")) || [];
    } catch {
      return [];
    }
  });

  const [interestedIds, setInterestedIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("tripmate-interested")) || [];
    } catch {
      return [];
    }
  });

  const [profileCreated, setProfileCreated] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [destinationFilter, setDestinationFilter] = useState("All");
  const [interestFilter, setInterestFilter] = useState("All");
  const [sortBy, setSortBy] = useState("match");
  const [activeTab, setActiveTab] = useState("matches");
  const [selectedPerson, setSelectedPerson] = useState(null);
  const [notice, setNotice] = useState("");
  const [session, setSession] = useState(null);
  const [plannerMode, setPlannerMode] = useState("new");
  const [tripDestination, setTripDestination] = useState("Warangal");
  const [tripDays, setTripDays] = useState("2");
  const [tripBudget, setTripBudget] = useState("5000");
  const [tripInterests, setTripInterests] = useState(["Culture", "Food"]);
  const [existingPlan, setExistingPlan] = useState("");
  const [tripSuggestions, setTripSuggestions] = useState(null);

  useEffect(() => {
    localStorage.setItem("tripmate-profile", JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    localStorage.setItem("tripmate-saved", JSON.stringify(savedIds));
  }, [savedIds]);

  useEffect(() => {
    localStorage.setItem("tripmate-interested", JSON.stringify(interestedIds));
  }, [interestedIds]);
  // Keep the Supabase authentication session in React state.
  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error("Could not load session:", error.message);
        return;
      }

      if (mounted) {
        setSession(data.session);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Load the signed-in user's saved traveler profile.
  useEffect(() => {
    if (!session?.user) return;

    let cancelled = false;

    async function loadProfile() {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", session.user.id)
        .maybeSingle();

      if (cancelled) return;

      if (error) {
        setNotice("Could not load your saved profile: " + error.message);
        return;
      }

      if (data) {
        setProfile((current) => ({
          ...current,
          name: data.name || "",
          age: data.age ? String(data.age) : "24",
          city: data.city || "Hyderabad",
          destination: data.destination || "Goa",
          dates: data.travel_dates || "Nov 12–16",
          budget: data.budget != null ? String(data.budget) : "8000",
          interests: data.interests || [],
          bio: data.bio || "",
        }));
      }
    }

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, [session]);

  const matchingTravelers = useMemo(() => {
    return sampleTravelers
      .filter((person) => person.name.toLowerCase() !== profile.name.trim().toLowerCase() || !profile.name.trim())
      .map((person) => ({
        ...person,
        score: getScore(profile, person),
        sharedInterests: profile.interests.filter((interest) =>
          person.interests.includes(interest)
        ),
      }))
      .filter((person) =>
        destinationFilter === "All" || person.destination === destinationFilter
      )
      .filter((person) =>
        interestFilter === "All" || person.interests.includes(interestFilter)
      )
      .filter((person) =>
        activeTab !== "saved" || savedIds.includes(person.id)
      )
      .sort((a, b) =>
        sortBy === "match" ? b.score - a.score : a.name.localeCompare(b.name)
      );
  }, [profile, destinationFilter, interestFilter, sortBy, activeTab, savedIds]);

  function updateProfile(event) {
    const { name, value } = event.target;
    setProfile((current) => ({ ...current, [name]: value }));
  }

  function toggleInterest(interest) {
    setProfile((current) => ({
      ...current,
      interests: current.interests.includes(interest)
        ? current.interests.filter((item) => item !== interest)
        : [...current.interests, interest],
    }));
  }

 
async function createProfile(event) {
  event.preventDefault();

  if (!session?.user) {
    setNotice("Please sign in before saving your traveler profile.");
    return;
  }

  if (!profile.name.trim()) {
    setNotice("Please enter your name first.");
    return;
  }

  if (profile.interests.length === 0) {
    setNotice("Choose at least one interest.");
    return;
  }

  const age = Number(profile.age);
  const budget = Number(profile.budget);

  if (!Number.isInteger(age) || age < 18 || age > 100) {
    setNotice("Please enter a valid age between 18 and 100.");
    return;
  }

  if (!Number.isFinite(budget) || budget < 0) {
    setNotice("Please enter a valid travel budget.");
    return;
  }

  const { error } = await supabase.from("profiles").upsert(
    {
      id: session.user.id,
      name: profile.name.trim(),
      age,
      city: profile.city.trim(),
      destination: profile.destination,
      travel_dates: profile.dates,
      budget,
      interests: profile.interests,
      bio: profile.bio.trim(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" }
  );

  if (error) {
    setNotice("Could not save your profile: " + error.message);
    return;
  }

  setProfileCreated(true);
  setShowForm(false);
  setActiveTab("matches");
  setNotice("Your traveler profile was saved to Supabase!");
  window.scrollTo({ top: 0, behavior: "smooth" });
}


  function toggleSaved(id) {
    setSavedIds((current) =>
      current.includes(id)
        ? current.filter((savedId) => savedId !== id)
        : [...current, id]
    );
  }

  function toggleInterested(id) {
    setInterestedIds((current) =>
      current.includes(id)
        ? current.filter((personId) => personId !== id)
        : [...current, id]
    );
  }
  function toggleTripInterest(interest) {
  setTripInterests((current) =>
    current.includes(interest)
      ? current.filter((item) => item !== interest)
      : [...current, interest]
  );
}

function generateTripSuggestions(event) {
  event.preventDefault();

  if (plannerMode === "new") {
    const days = Math.max(1, Math.min(Number(tripDays) || 1, 7));
    const budget = Math.max(0, Number(tripBudget) || 0);

    const placesByDestination = {
      warangal: [
        "Thousand Pillar Temple",
        "Warangal Fort",
        "Bhadrakali Lake",
        "Ramappa Temple",
        "Pakhal Lake",
      ],
      hyderabad: [
        "Charminar",
        "Golconda Fort",
        "Salar Jung Museum",
        "Chowmahalla Palace",
        "Hussain Sagar",
      ],
      goa: [
        "Calangute Beach",
        "Fort Aguada",
        "Old Goa churches",
        "Anjuna Beach",
        "Fontainhas",
      ],
      jaipur: [
        "Amber Fort",
        "Hawa Mahal",
        "City Palace",
        "Jantar Mantar",
        "Johari Bazaar",
      ],
      coorg: [
        "Abbey Falls",
        "Raja's Seat",
        "Dubare Elephant Camp",
        "Madikeri Fort",
        "Coffee plantations",
      ],
      manali: [
        "Hadimba Temple",
        "Old Manali",
        "Solang Valley",
        "Vashisht Hot Springs",
        "Mall Road",
      ],
      kerala: [
        "Alleppey backwaters",
        "Fort Kochi",
        "Munnar tea gardens",
        "Mattupetty Dam",
        "Kovalam Beach",
      ],
    };

    const destinationKey = tripDestination.trim().toLowerCase();
    const places = placesByDestination[destinationKey] || [
      `Explore the main attractions in ${tripDestination}`,
      "Visit a local cultural or historical site",
      "Explore a popular local market",
      "Try regional food",
      "Visit a nearby nature spot",
    ];

    const itinerary = Array.from({ length: days }, (_, index) => {
      const first = places[(index * 2) % places.length];
      const second = places[(index * 2 + 1) % places.length];

      return {
        day: index + 1,
        places: [first, second].filter(
          (place, placeIndex, all) => all.indexOf(place) === placeIndex
        ),
      };
    });

    const selectedInterests = tripInterests.length
      ? tripInterests.join(", ")
      : "general sightseeing";

    setTripSuggestions({
      type: "new",
      destination: tripDestination.trim(),
      days,
      budget,
      itinerary,
      interests: selectedInterests,
      dailyBudget: Math.round(budget / days),
    });
  } else {
    if (!existingPlan.trim()) {
      setNotice("Please paste your current itinerary first.");
      return;
    }

    setTripSuggestions({
      type: "existing",
      destination: tripDestination.trim(),
      plan: existingPlan.trim(),
    });
  }

  setNotice("");
  window.setTimeout(() => {
    document.getElementById("trip-results")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, 100);
}

function findBuddiesForTrip() {
  setProfile((current) => ({
    ...current,
    destination: tripSuggestions?.destination || tripDestination,
  }));
  setDestinationFilter("All");
  setInterestFilter("All");
  setActiveTab("matches");
  setNotice(
    `Your profile destination is set to ${tripSuggestions?.destination || tripDestination}. Browse the demo travelers below.`
  );
  document.getElementById("matches")?.scrollIntoView({
    behavior: "smooth",
  });
}

  return (
    <div className="app">
      <nav className="navbar">
        <a className="logo" href="#">✈ TripMate<span>.</span></a>
        <div className="nav-links">
          <a href="#matches">Discover</a>
          <a href="#planner">Plan a trip</a>
          <a href="#how">How it works</a>
          <a href="#account">Account</a>
          <button className="nav-button" onClick={() => setShowForm(true)}>
            {profile.name ? "Edit my profile" : "Create profile"} ↗
          </button>
        </div>
      </nav>

      <header className="hero">
        <div className="hero-content">
          <div className="eyebrow">✦ YOUR PEOPLE ARE OUT THERE</div>
          <h1>Find your crew.<br />Share the <span>journey.</span></h1>
          <p>Meet travelers who love the same places, share your travel vibe and turn your next trip into a great story.</p>
          <button className="primary-button" onClick={() => setShowForm(true)}>
            {profile.name ? "Update my travel profile" : "Create my travel profile"} <span>↗</span>
          </button>
          <div className="hero-note">🌍 Discover people · Match by interests · Travel together</div>
        </div>
        <div className="hero-art">
          <div className="sun"></div>
          <div className="mountain mountain-back"></div>
          <div className="mountain mountain-front"></div>
          <div className="hero-sticker sticker-one">✈️ Let's go!</div>
          <div className="hero-sticker sticker-two">☀️ Find your crew</div>
          <div className="hero-card">
            <div className="avatar-row"><span>👩🏻</span><span>👨🏽</span><span>👩🏽</span><span>👨🏻</span></div>
            <div><strong>Better trips start with people.</strong><small>Find your next travel buddy.</small></div>
          </div>
        </div>
      </header>
            <section className="planner-section" id="planner">
        <div className="planner-heading">
          <div className="eyebrow">YOUR PERSONAL TRIP ASSISTANT</div>
          <h2>Plan a trip your way<span>.</span></h2>
          <p>
            Need ideas for your next adventure, or already have a plan?
            TripMate can help you organise your journey.
          </p>
        </div>

        <div className="planner-panel">
          <div className="planner-tabs">
            <button
              type="button"
              className={plannerMode === "new" ? "planner-tab active" : "planner-tab"}
              onClick={() => {
                setPlannerMode("new");
                setTripSuggestions(null);
              }}
            >
              ✨ Plan a new trip
            </button>
            <button
              type="button"
              className={plannerMode === "existing" ? "planner-tab active" : "planner-tab"}
              onClick={() => {
                setPlannerMode("existing");
                setTripSuggestions(null);
              }}
            >
              📝 Improve my plan
            </button>
          </div>

          <form className="planner-form" onSubmit={generateTripSuggestions}>
            <label>
              Where do you want to go?
              <input
                value={tripDestination}
                onChange={(event) => setTripDestination(event.target.value)}
                placeholder="e.g. Warangal, Goa or Jaipur"
                required
                maxLength={80}
              />
            </label>

            {plannerMode === "new" ? (
              <>
                <div className="planner-form-grid">
                  <label>
                    Number of days
                    <select
                      value={tripDays}
                      onChange={(event) => setTripDays(event.target.value)}
                    >
                      <option value="1">1 day</option>
                      <option value="2">2 days</option>
                      <option value="3">3 days</option>
                      <option value="4">4 days</option>
                      <option value="5">5 days</option>
                      <option value="7">7 days</option>
                    </select>
                  </label>

                  <label>
                    Total budget per person (₹)
                    <input
                      type="number"
                      min="0"
                      value={tripBudget}
                      onChange={(event) => setTripBudget(event.target.value)}
                      required
                    />
                  </label>
                </div>

                <fieldset className="planner-interests">
                  <legend>What would you like to do?</legend>
                  <div className="interest-choices">
                    {interestOptions.map((interest) => (
                      <button
                        key={interest}
                        type="button"
                        className={
                          tripInterests.includes(interest)
                            ? "choice selected"
                            : "choice"
                        }
                        onClick={() => toggleTripInterest(interest)}
                      >
                        {tripInterests.includes(interest) ? "✓ " : "+ "}
                        {interest}
                      </button>
                    ))}
                  </div>
                </fieldset>
              </>
            ) : (
              <label>
                Paste your existing itinerary
                <textarea
                  value={existingPlan}
                  onChange={(event) => setExistingPlan(event.target.value)}
                  placeholder={"Day 1: Visit the fort in the morning...\nDay 2: Visit nearby attractions..."}
                  rows={6}
                  required
                />
              </label>
            )}

            <button className="primary-button planner-submit" type="submit">
              {plannerMode === "new"
                ? "Suggest my itinerary ↗"
                : "Improve my itinerary ↗"}
            </button>

            <p className="planner-disclaimer">
              Suggestions are a demo. Check local transport, opening hours,
              safety information and prices before travelling.
            </p>
          </form>
        </div>

        {tripSuggestions && (
          <div className="planner-results" id="trip-results">
            <div className="eyebrow">YOUR TRIP OVERVIEW</div>
            <h3>{tripSuggestions.destination} travel plan</h3>

            {tripSuggestions.type === "new" ? (
              <>
                <div className="planner-summary">
                  <div>
                    <span>🗓️</span>
                    <strong>{tripSuggestions.days} days</strong>
                  </div>
                  <div>
                    <span>💰</span>
                    <strong>
                      ₹{tripSuggestions.budget.toLocaleString("en-IN")} budget
                    </strong>
                  </div>
                  <div>
                    <span>🎯</span>
                    <strong>{tripSuggestions.interests}</strong>
                  </div>
                </div>

                <div className="itinerary-list">
                  {tripSuggestions.itinerary.map((day) => (
                    <article className="itinerary-day" key={day.day}>
                      <span className="day-number">DAY {day.day}</span>
                      <div>
                        <h4>Explore and discover</h4>
                        <ul>
                          {day.places.map((place) => (
                            <li key={place}>{place}</li>
                          ))}
                        </ul>
                      </div>
                    </article>
                  ))}
                </div>

                <div className="budget-estimate">
                  <h4>Suggested budget split</h4>
                  <p>
                    Your target budget is ₹
                    {tripSuggestions.budget.toLocaleString("en-IN")} per person,
                    or about ₹
                    {tripSuggestions.dailyBudget.toLocaleString("en-IN")} per
                    day.
                  </p>
                  <p>
                    Consider allocating it across transport, accommodation,
                    meals, entry tickets and an emergency buffer. Actual costs
                    will depend on your travel dates and choices.
                  </p>
                </div>
              </>
            ) : (
              <div className="existing-plan-review">
                <h4>Your submitted plan</h4>
                <pre>{tripSuggestions.plan}</pre>
                <h4>Suggestions to review</h4>
                <ul>
                  <li>
                    Group nearby attractions together to reduce travel time.
                  </li>
                  <li>
                    Check opening days and travel times before finalising each
                    day.
                  </li>
                  <li>
                    Keep time for meals, breaks and unexpected delays.
                  </li>
                  <li>
                    Compare transport and accommodation costs with your budget.
                  </li>
                  <li>
                    Keep a backup activity in case of bad weather or closures.
                  </li>
                </ul>
                <p>
                  These are general planning tips, not an AI analysis of the
                  itinerary.
                </p>
              </div>
            )}

            <button
              className="primary-button"
              onClick={findBuddiesForTrip}
            >
              Find travel buddies for this trip ↗
            </button>
          </div>
        )}
      </section>

      {notice && (
        <div className="notice" role="status">
          {notice}
          <button onClick={() => setNotice("")} aria-label="Dismiss message">✕</button>
        </div>
      )}

      <main id="matches" className="explore">
        <div className="section-heading">
          <div>
            <div className="eyebrow">SMART TRAVEL MATCHING</div>
            <h2>Meet your travel crew<span>.</span></h2>
          </div>
          <p>Compatibility scores are based on your travel preferences.</p>
        </div>

        <section className="profile-summary">
          <div className="profile-avatar">{profile.name ? profile.name[0].toUpperCase() : "✈️"}</div>
          <div className="profile-summary-text">
            <strong>{profile.name || "Your traveler profile"}</strong>
            <span>{profile.name ? `${profile.age} · ${profile.city} · Planning ${profile.destination}` : "Create a profile to personalize your matches."}</span>
          </div>
          <button className="outline-button" onClick={() => setShowForm(true)}>
            {profile.name ? "Edit profile" : "Set up profile"}
          </button>
        </section>

        <div className="match-controls">
          <div className="tabs">
            <button className={activeTab === "matches" ? "tab active" : "tab"} onClick={() => setActiveTab("matches")}>✨ Discover</button>
            <button className={activeTab === "saved" ? "tab active" : "tab"} onClick={() => setActiveTab("saved")}>♡ Shortlist ({savedIds.length})</button>
          </div>
          <div className="filters">
            <label>📍 Destination
              <select value={destinationFilter} onChange={(e) => setDestinationFilter(e.target.value)}>
                <option value="All">All destinations</option>
                <option>Goa</option><option>Manali</option><option>Jaipur</option><option>Kerala</option><option>Coorg</option>
              </select>
            </label>
            <label>✨ Interest
              <select value={interestFilter} onChange={(e) => setInterestFilter(e.target.value)}>
                <option value="All">All interests</option>
                {interestOptions.map((interest) => <option key={interest}>{interest}</option>)}
              </select>
            </label>
            <label>↕ Sort by
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <option value="match">Best match</option>
                <option value="name">Name A–Z</option>
              </select>
            </label>
          </div>
        </div>

        <div className="results-line">
          <span><strong>{matchingTravelers.length}</strong> travelers found</span>
          <span>Demo profiles · No real accounts</span>
        </div>

        <div className="trip-grid">
          {matchingTravelers.map((person) => (
            <article className="trip-card" key={person.id}>
              <div className="trip-art" style={{ background: ["#e0f2fe", "#ede9fe", "#ffedd5", "#dcfce7"][person.id % 4] }}>
                <span className="trip-emoji">{person.emoji}</span>
                <span className="trip-style">{person.destination}</span>
                <span className="trip-date">{person.dates}</span>
                <div className="match-score">{person.score}% match</div>
              </div>
              <div className="trip-info">
                <div className="trip-title">
                  <h3>{person.name}</h3>
                  <span>{person.age} yrs</span>
                </div>
                <div className="traveler">
                  <div className="person-avatar">{person.name[0]}</div>
                  <div><strong>📍 {person.city}</strong><small>Budget ₹{Number(person.budget).toLocaleString("en-IN")}</small></div>
                </div>
                <p>{person.bio}</p>
                <div className="interest-tags">
                  {person.interests.map((interest) => (
                    <span key={interest} className={profile.interests.includes(interest) ? "interest-tag shared" : "interest-tag"}>{interest}</span>
                  ))}
                </div>
                <div className="shared-note">
                  {person.sharedInterests.length
                    ? `✨ ${person.sharedInterests.length} shared interest${person.sharedInterests.length > 1 ? "s" : ""}`
                    : "Explore a new interest together"}
                </div>
                <div className="trip-footer">
                  <button className="save-button" onClick={() => toggleSaved(person.id)}>
                    {savedIds.includes(person.id) ? "♥ Saved" : "♡ Save"}
                  </button>
                  <button onClick={() => setSelectedPerson(person)}>View profile ↗</button>
                </div>
              </div>
            </article>
          ))}
        </div>

        {matchingTravelers.length === 0 && (
          <div className="empty-state">
            <div>🧭</div>
            <h3>No travelers found</h3>
            <p>Try another filter, or discover more travelers.</p>
            <button className="primary-button" onClick={() => { setDestinationFilter("All"); setInterestFilter("All"); setActiveTab("matches"); }}>Show all travelers</button>
          </div>
        )}
      </main>

      <section className="how" id="how">
        <div className="eyebrow">YOUR NEXT ADVENTURE</div>
        <h2>Find your people.<br /><span>Make memories.</span></h2>
        <p>Build your profile, discover people with similar plans and shortlist the travelers you'd like to know.</p>
        <button className="primary-button" onClick={() => setShowForm(true)}>Build my profile ↗</button>
      </section>
      
<section id="account" className="planner-section">
  {session ? (
    <div className="auth-panel">
      <h2>Welcome to TripMate!</h2>
      <p>You are signed in as {session.user.email}.</p>
      <button
        className="primary-button"
        onClick={async () => {
          const { error } = await supabase.auth.signOut();

          if (error) {
            setNotice(error.message);
          } else {
            setNotice("You have signed out.");
          }
        }}
      >
        Sign out
      </button>
    </div>
  ) : (
    <Auth />
  )}
</section>


      <footer>
        <a className="logo" href="#">✈ TripMate<span>.</span></a>
        <p>Made for journeys that bring people together.<span>Front-end demo with sample profiles. No real messaging or bookings.</span></p>
      </footer>

      {showForm && (
        <div className="modal-backdrop" onClick={() => setShowForm(false)}>
          <form className="modal profile-form" onSubmit={createProfile} onClick={(e) => e.stopPropagation()}>
            <button type="button" className="modal-close" onClick={() => setShowForm(false)}>✕</button>
            <div className="eyebrow">YOUR ADVENTURE STARTS HERE</div>
            <h2>Create your traveler profile</h2>
            <p>Tell us a little about yourself so we can find more compatible travel buddies.</p>

            <div className="form-grid">
              <label>Full name
                <input name="name" value={profile.name} onChange={updateProfile} placeholder="e.g. Yashwanth Kumar" required maxLength={60} />
              </label>
              <label>Age
                <input name="age" type="number" min="18" max="100" value={profile.age} onChange={updateProfile} required />
              </label>
              <label>Home city
                <input name="city" value={profile.city} onChange={updateProfile} placeholder="e.g. Hyderabad" required maxLength={60} />
              </label>
              <label>Destination
                <select name="destination" value={profile.destination} onChange={updateProfile}>
                  <option>Goa</option><option>Manali</option><option>Jaipur</option><option>Kerala</option><option>Coorg</option>
                </select>
              </label>
              <label>Travel dates
                <select name="dates" value={profile.dates} onChange={updateProfile}>
                  <option>Nov 12–16</option><option>Nov 14–17</option><option>Nov 16–19</option><option>Nov 18–23</option><option>Nov 20–25</option>
                </select>
              </label>
              <label>Budget per person (₹)
                <input name="budget" type="number" min="1000" max="1000000" step="500" value={profile.budget} onChange={updateProfile} required />
              </label>
            </div>

            <fieldset>
              <legend>What do you enjoy? Choose at least one.</legend>
              <div className="interest-choices">
                {interestOptions.map((interest) => (
                  <button
                    key={interest}
                    type="button"
                    className={profile.interests.includes(interest) ? "choice selected" : "choice"}
                    onClick={() => toggleInterest(interest)}
                  >
                    {profile.interests.includes(interest) ? "✓ " : "+ "}{interest}
                  </button>
                ))}
              </div>
            </fieldset>

            <label>Short bio (optional)
              <textarea name="bio" value={profile.bio} onChange={updateProfile} placeholder="What kind of trip would you love?" rows="3" maxLength={240} />
            </label>

            <button className="primary-button submit-profile" type="submit">Save profile & find matches ↗</button>
            <small className="demo-note">Demo only. Your profile is stored in this browser, not published online.</small>
          </form>
        </div>
      )}

      {selectedPerson && (
        <div className="modal-backdrop" onClick={() => setSelectedPerson(null)}>
          <div className="modal person-modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelectedPerson(null)}>✕</button>
            <div className="modal-emoji">{selectedPerson.emoji}</div>
            <div className="eyebrow">TRAVELER PROFILE · {selectedPerson.score}% MATCH</div>
            <h2>{selectedPerson.name}, {selectedPerson.age}</h2>
            <p>{selectedPerson.bio}</p>
            <div className="modal-details">
              <span>📍 Home city: {selectedPerson.city}</span>
              <span>🗺️ Destination: {selectedPerson.destination}</span>
              <span>📅 Travel dates: {selectedPerson.dates}</span>
              <span>💰 Budget: ₹{Number(selectedPerson.budget).toLocaleString("en-IN")}</span>
              <span>✨ Interests: {selectedPerson.interests.join(", ")}</span>
            </div>
            <button className="primary-button modal-join" onClick={() => toggleInterested(selectedPerson.id)}>
              {interestedIds.includes(selectedPerson.id) ? "✓ Interest recorded" : "I'm interested in this traveler"}
            </button>
            <small className="demo-note">This is a local demo. No message is sent and no real traveler is contacted.</small>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
