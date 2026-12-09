import { useCallback, useEffect, useState } from "react";
import "./App.css";

const API = "/api";
const TODAY = new Date().toISOString().slice(0, 10);
const STATUS_LABELS = {
  requested: "Requested",
  accepted: "Accepted",
  arriving: "Arriving",
  in_progress: "In progress",
  completed: "Completed",
  cancelled: "Cancelled",
  rejected: "Rejected",
};
const AVAILABILITY_LABELS = {
  available: "Available",
  busy: "Busy",
  offline: "Offline",
  pending_approval: "Pending approval",
  suspended: "Suspended",
};

async function request(path, options = {}, token) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}
function jsonBody(value) {
  return JSON.stringify(value);
}
function StatusBadge({ status, availability = false }) {
  const label = availability
    ? AVAILABILITY_LABELS[status] || status
    : STATUS_LABELS[status] || status;
  return <span className={`status-badge status-${status}`}>{label}</span>;
}
function formatMoney(value) {
  return `PHP ${Number(value || 0).toFixed(2)}`;
}
function formatDate(value) {
  if (!value) return "—";
  return new Date(String(value).replace(" ", "T")).toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function PasswordField({ value, onChange, minLength, placeholder, required = true }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="password-field">
      <input
        type={visible ? "text" : "password"}
        minLength={minLength}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
      />
      <button
        type="button"
        className="password-toggle"
        onClick={() => setVisible(!visible)}
        aria-label={visible ? "Hide password" : "Show password"}
        title={visible ? "Hide password" : "Show password"}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="password-eye-icon">
          {visible ? (
            <>
              <path d="M3 3l18 18" />
              <path d="M10.6 10.7a2 2 0 0 0 2.7 2.7" />
              <path d="M9.9 5.2A11.5 11.5 0 0 1 12 5c5 0 8.7 4.2 9.8 7a11.8 11.8 0 0 1-3.1 4.4M6.2 6.2C3.9 7.7 2.6 10 2.2 12c1.1 2.8 4.8 7 9.8 7 1.1 0 2.2-.2 3.1-.6" />
            </>
          ) : (
            <>
              <path d="M2.2 12C3.3 9.2 7 5 12 5s8.7 4.2 9.8 7c-1.1 2.8-4.8 7-9.8 7S3.3 14.8 2.2 12Z" />
              <circle cx="12" cy="12" r="2.5" />
            </>
          )}
        </svg>
      </button>
    </div>
  );
}

function AuthPanel({ mode, onModeChange, onSuccess, onClose }) {
  const [role, setRole] = useState("customer");
  const [fields, setFields] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    licenseNumber: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const isRegister = mode === "register";
  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const path =
        isRegister && role === "driver"
          ? "/auth/driver/register"
          : `/auth/${isRegister ? "register" : "login"}`;
      const data = await request(path, {
        method: "POST",
        body: jsonBody(
          isRegister
            ? fields
            : { email: fields.email, password: fields.password },
        ),
      });
      onSuccess({ ...data.user, token: data.token });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="modal-backdrop">
      <section className="auth-card">
        <button className="modal-close" onClick={onClose} aria-label="Close">
          ×
        </button>
        <div className="eyebrow">EBIKE / RESERVE</div>
        <h2>{isRegister ? "Create your account" : "Welcome back"}</h2>
        <p className="muted">
          {isRegister
            ? "Join the city’s cleaner way to move."
            : "Sign in to book rides and manage your trips."}
        </p>
        {isRegister && (
          <div className="segmented">
            <button
              className={role === "customer" ? "active" : ""}
              onClick={() => setRole("customer")}
              type="button"
            >
              Customer
            </button>
            <button
              className={role === "driver" ? "active" : ""}
              onClick={() => setRole("driver")}
              type="button"
            >
              Driver
            </button>
          </div>
        )}
        <form onSubmit={submit} className="stack-form">
          {isRegister && (
            <input
              value={fields.name}
              onChange={(e) => setFields({ ...fields, name: e.target.value })}
              placeholder="Full name"
              required
            />
          )}
          {isRegister && role === "driver" && (
            <>
              <input
                value={fields.phone}
                onChange={(e) =>
                  setFields({ ...fields, phone: e.target.value })
                }
                placeholder="Phone number"
                required
              />
              <input
                value={fields.licenseNumber}
                onChange={(e) =>
                  setFields({ ...fields, licenseNumber: e.target.value })
                }
                placeholder="License number"
                required
              />
            </>
          )}
          <input
            type="email"
            value={fields.email}
            onChange={(e) => setFields({ ...fields, email: e.target.value })}
            placeholder="Email address"
            required
          />
          <PasswordField
            minLength={isRegister ? 8 : undefined}
            value={fields.password}
            onChange={(e) => setFields({ ...fields, password: e.target.value })}
            placeholder={isRegister ? "Password (8+ characters)" : "Password"}
          />
          {error && <div className="form-error">{error}</div>}
          <button className="primary-button" disabled={loading}>
            {loading
              ? "Please wait…"
              : isRegister
                ? "Create account"
                : "Sign in"}
          </button>
        </form>
        <button
          className="text-button"
          onClick={() => {
            setError("");
            onModeChange(isRegister ? "login" : "register");
          }}
        >
          {isRegister
            ? "Already have an account? Sign in"
            : "Need an account? Create one"}
        </button>
      </section>
    </div>
  );
}

function Header({ user, onAuth, onLogout, onHome }) {
  return (
    <header className="topbar">
      <button className="brand" onClick={onHome}>
        <span className="brand-mark">E</span>BIKE <span>/ RESERVE</span>
      </button>
      <div className="topbar-actions">
        {user ? (
          <>
            <span className="user-pill">
              {user.name} <small>{user.role}</small>
            </span>
            <button className="outline-button" onClick={onLogout}>
              Sign out
            </button>
          </>
        ) : (
          <>
            <button className="outline-button" onClick={() => onAuth("login")}>
              Sign in
            </button>
            <button
              className="primary-button small"
              onClick={() => onAuth("register")}
            >
              Create account
            </button>
          </>
        )}
      </div>
    </header>
  );
}
function Landing({ onAuth }) {
  return (
    <main className="landing">
      <section className="hero-card">
        <div>
          <div className="eyebrow light">CITY RIDES, REIMAGINED</div>
          <h1>
            Move easy.
            <br />
            <em>Ride electric.</em>
          </h1>
          <p>
            Request a reliable EBIKE ride from your doorstep to wherever the day
            takes you.
          </p>
          <button className="light-button" onClick={() => onAuth("register")}>
            Book a ride <span>→</span>
          </button>
        </div>
        <div className="hero-orbit">
          <div className="orbit-ring" />
          <div className="hero-bike">E</div>
          <span className="orbit-dot one" />
          <span className="orbit-dot two" />
        </div>
      </section>
      <section className="feature-row">
        <div>
          <strong>01</strong>
          <h3>Simple booking</h3>
          <p>
            Text-based pickup and destination. Clear fare before you confirm.
          </p>
        </div>
        <div>
          <strong>02</strong>
          <h3>Verified drivers</h3>
          <p>See driver availability, profile, rating, and assigned EBIKE.</p>
        </div>
        <div>
          <strong>03</strong>
          <h3>Ride with confidence</h3>
          <p>Follow every status from request to completed receipt.</p>
        </div>
      </section>
    </main>
  );
}

function DriverCard({ driver, selected, onSelect }) {
  const available = driver.availabilityStatus === "available";
  return (
    <button
      type="button"
      className={`driver-card ${selected ? "selected" : ""} ${!available ? "dimmed" : ""}`}
      onClick={() => available && onSelect(driver.id)}
      disabled={!available}
    >
      <span className="driver-avatar">
        {(driver.name || "D").slice(0, 1).toUpperCase()}
      </span>
      <span className="driver-card-copy">
        <strong>{driver.name}</strong>
        <small>{driver.vehicle?.name || "EBIKE assignment pending"}</small>
        <span className="driver-meta">
          ★ {driver.ratingAvg.toFixed(1)} · {driver.totalRides} rides
        </span>
      </span>
      <StatusBadge status={driver.availabilityStatus} availability />
    </button>
  );
}
function RideCard({ ride, onCancel, onRate, onReassign, drivers = [] }) {
  const [rating, setRating] = useState(ride.rating?.rating || 0);
  const [feedback, setFeedback] = useState(ride.rating?.feedback || "");
  const [showRate, setShowRate] = useState(false);
  const [driverId, setDriverId] = useState("");
  const canCancel = ["requested", "rejected", "accepted", "arriving"].includes(
    ride.status,
  );
  return (
    <article className="ride-card">
      <div className="ride-card-head">
        <div>
          <span className="ride-id">RIDE #{ride.id}</span>
          <h3>
            {ride.pickup_location} <span>→</span> {ride.destination}
          </h3>
        </div>
        <StatusBadge status={ride.status} />
      </div>
      <div className="ride-info-grid">
        <div>
          <small>Schedule</small>
          <strong>{formatDate(ride.start_datetime)}</strong>
        </div>
        <div>
          <small>Passengers</small>
          <strong>{ride.passengers}</strong>
        </div>
        <div>
          <small>Fare</small>
          <strong>{formatMoney(ride.total_price)}</strong>
        </div>
      </div>
      {ride.driver ? (
        <div className="assigned-driver">
          <span className="driver-avatar">{ride.driver.name?.slice(0, 1)}</span>
          <div>
            <small>Assigned driver</small>
            <strong>{ride.driver.name}</strong>
            <span>
              {ride.driver.verificationStatus === "approved"
                ? `★ ${Number(ride.driver.ratingAvg || 0).toFixed(1)} · ${ride.driver.phone || "Contact available"}`
                : "Verification pending"}
            </span>
          </div>
          <div className="assigned-ebike">{ride.vehicle?.name}</div>
        </div>
      ) : (
        <div className="unassigned-note">
          Waiting for a driver to accept this request.
        </div>
      )}
      {ride.status === "rejected" && onReassign && (
        <div className="reassign-box">
          <strong>Choose another available driver</strong>
          <div className="inline-actions">
            <select
              value={driverId}
              onChange={(e) => setDriverId(e.target.value)}
            >
              <option value="">Select driver</option>
              {drivers
                .filter((driver) => driver.availabilityStatus === "available")
                .map((driver) => (
                  <option key={driver.id} value={driver.id}>
                    {driver.name}
                  </option>
                ))}
            </select>
            <button
              className="primary-button small"
              disabled={!driverId}
              onClick={() => onReassign(ride.id, driverId)}
            >
              Send request
            </button>
          </div>
        </div>
      )}
      <div className="ride-card-foot">
        <span className="muted">
          Payment: {ride.payment_status || "pending"}
        </span>
        <div className="inline-actions">
          {canCancel && (
            <button className="danger-button" onClick={() => onCancel(ride.id)}>
              Cancel
            </button>
          )}
          {ride.status === "completed" && !ride.rating && (
            <button
              className="outline-button"
              onClick={() => setShowRate(!showRate)}
            >
              Rate ride
            </button>
          )}
        </div>
      </div>
      {showRate && (
        <div className="rating-box">
          <div className="stars">
            {[1, 2, 3, 4, 5].map((item) => (
              <button
                type="button"
                key={item}
                className={item <= rating ? "selected" : ""}
                onClick={() => setRating(item)}
              >
                ★
              </button>
            ))}
          </div>
          <textarea
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Tell us about your ride"
          />
          <button
            className="primary-button small"
            disabled={!rating}
            onClick={() => {
              onRate(ride.id, rating, feedback);
              setShowRate(false);
            }}
          >
            Submit review
          </button>
        </div>
      )}
      {ride.rating && (
        <div className="review-line">
          Your rating: {"★".repeat(ride.rating.rating)}{" "}
          {ride.rating.feedback && `· “${ride.rating.feedback}”`}
        </div>
      )}
    </article>
  );
}

function CustomerDashboard({ user, toast }) {
  const [tab, setTab] = useState("book");
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [error, setError] = useState("");
  const [booking, setBooking] = useState({
    pickup: "",
    destination: "",
    date: "",
    time: "08:00",
    passengers: 1,
    durationHours: 1,
    vehicleId: "",
    driverId: "",
  });
  const load = useCallback(async () => {
    try {
      const [vehicleData, driverData, rideData] = await Promise.all([
        request("/vehicles"),
        request("/drivers", {}, user.token),
        request("/reservations/user", {}, user.token),
      ]);
      setVehicles(vehicleData);
      setDrivers(driverData);
      setRides(rideData);
      setBooking((current) => ({
        ...current,
        vehicleId: current.vehicleId || String(vehicleData[0]?.id || ""),
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user.token]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, [load]);
  const selectedVehicle = vehicles.find(
    (item) => String(item.id) === String(booking.vehicleId),
  );
  const selectedDriver = drivers.find(
    (item) => String(item.id) === String(booking.driverId),
  );
  const fare =
    Number(selectedVehicle?.price_per_hour || 0) *
    Number(booking.durationHours || 0);
  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (
      !booking.pickup.trim() ||
      !booking.destination.trim() ||
      !booking.vehicleId
    )
      return setError("Choose an EBIKE and enter both locations.");
    if (!reviewing) return setReviewing(true);
    setSubmitting(true);
    try {
      await request(
        "/reservations",
        {
          method: "POST",
          body: jsonBody({
            pickupLocation: booking.pickup,
            destination: booking.destination,
            reservationDate: booking.date,
            reservationTime: booking.time,
            vehicleId: Number(booking.vehicleId),
            driverId: booking.driverId ? Number(booking.driverId) : undefined,
            passengers: Number(booking.passengers),
            durationHours: Number(booking.durationHours),
          }),
        },
        user.token,
      );
      toast("Ride request sent to the driver queue.");
      setBooking({
        pickup: "",
        destination: "",
        date: "",
        time: "08:00",
        passengers: 1,
        durationHours: 1,
        vehicleId: String(vehicles[0]?.id || ""),
        driverId: "",
      });
      setReviewing(false);
      await load();
      setTab("rides");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };
  const cancel = async (id) => {
    try {
      await request(`/reservations/${id}`, { method: "DELETE" }, user.token);
      toast("Ride cancelled.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  };
  const rate = async (id, rating, feedback) => {
    try {
      await request(
        `/reservations/${id}/rating`,
        { method: "POST", body: jsonBody({ rating, feedback }) },
        user.token,
      );
      toast("Thanks for your feedback.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  };
  const reassign = async (id, driverId) => {
    try {
      await request(
        `/reservations/${id}/reassign`,
        { method: "POST", body: jsonBody({ driverId: Number(driverId) }) },
        user.token,
      );
      toast("Ride request sent to the new driver.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  };
  if (loading) return <Loading />;
  return (
    <main className="workspace">
      <div className="workspace-heading">
        <div>
          <div className="eyebrow">CUSTOMER PORTAL</div>
          <h1>Where are you headed?</h1>
          <p className="muted">
            Request a verified EBIKE ride and follow it from pickup to receipt.
          </p>
        </div>
        <div className="live-chip">
          <i /> Driver network live
        </div>
      </div>
      <nav className="workspace-tabs">
        <button
          className={tab === "book" ? "active" : ""}
          onClick={() => setTab("book")}
        >
          Book a ride
        </button>
        <button
          className={tab === "rides" ? "active" : ""}
          onClick={() => setTab("rides")}
        >
          My rides <span>{rides.length}</span>
        </button>
      </nav>
      {error && <div className="form-error page-error">{error}</div>}
      {tab === "book" ? (
        <div className="customer-grid">
          <section className="panel booking-panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">NEW REQUEST</span>
                <h2>{reviewing ? "Review your ride" : "Plan your ride"}</h2>
              </div>
              <span className="step-label">
                {reviewing ? "02 / 02" : "01 / 02"}
              </span>
            </div>
            <form onSubmit={submit} className="stack-form">
              <label>
                Pickup location
                <input
                  value={booking.pickup}
                  onChange={(e) =>
                    setBooking({ ...booking, pickup: e.target.value })
                  }
                  placeholder="Where should we pick you up?"
                  required
                />
              </label>
              <label>
                Destination
                <input
                  value={booking.destination}
                  onChange={(e) =>
                    setBooking({ ...booking, destination: e.target.value })
                  }
                  placeholder="Where are you going?"
                  required
                />
              </label>
              <div className="form-row">
                <label>
                  Date
                  <input
                    type="date"
                    min={TODAY}
                    value={booking.date}
                    onChange={(e) =>
                      setBooking({ ...booking, date: e.target.value })
                    }
                    required
                  />
                </label>
                <label>
                  Pickup time
                  <input
                    type="time"
                    value={booking.time}
                    onChange={(e) =>
                      setBooking({ ...booking, time: e.target.value })
                    }
                    required
                  />
                </label>
              </div>
              <div className="form-row">
                <label>
                  Passengers
                  <select
                    value={booking.passengers}
                    onChange={(e) =>
                      setBooking({ ...booking, passengers: e.target.value })
                    }
                  >
                    {[1, 2, 3, 4, 5, 6].map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Duration
                  <select
                    value={booking.durationHours}
                    onChange={(e) =>
                      setBooking({ ...booking, durationHours: e.target.value })
                    }
                  >
                    {[1, 2, 3, 4, 5, 6, 8, 12].map((item) => (
                      <option key={item} value={item}>
                        {item} {item === 1 ? "hour" : "hours"}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label>
                Choose an EBIKE
                <select
                  value={booking.vehicleId}
                  onChange={(e) =>
                    setBooking({ ...booking, vehicleId: e.target.value })
                  }
                >
                  {vehicles.map((vehicle) => (
                    <option
                      value={vehicle.id}
                      key={vehicle.id}
                      disabled={vehicle.status !== "available"}
                    >
                      {vehicle.vehicle_name} ·{" "}
                      {formatMoney(vehicle.price_per_hour)}/hr{" "}
                      {vehicle.status !== "available"
                        ? `· ${vehicle.status}`
                        : ""}
                    </option>
                  ))}
                </select>
              </label>
              <div className="fare-preview">
                <span>Estimated fare</span>
                <strong>{formatMoney(fare)}</strong>
                <small>Based on the selected EBIKE rate and duration.</small>
              </div>
              {reviewing && (
                <div className="review-summary">
                  <strong>Ready to request?</strong>
                  <span>
                    {booking.pickup} → {booking.destination}
                  </span>
                  <span>
                    {booking.date} at {booking.time} · {booking.passengers}{" "}
                    passenger(s) · {selectedVehicle?.vehicle_name}
                  </span>
                  {selectedDriver && (
                    <span>Preferred driver: {selectedDriver.name}</span>
                  )}
                </div>
              )}
              {reviewing && (
                <button
                  type="button"
                  className="outline-button"
                  onClick={() => setReviewing(false)}
                >
                  Edit details
                </button>
              )}
              <button className="primary-button" disabled={submitting}>
                {submitting
                  ? "Sending request…"
                  : reviewing
                    ? "Confirm ride request"
                    : "Review ride details"}
              </button>
            </form>
          </section>
          <section className="panel drivers-panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">DRIVER NETWORK</span>
                <h2>Choose your driver</h2>
              </div>
              <span className="step-label">Optional</span>
            </div>
            <p className="muted">
              Available drivers can accept immediately. You can also send an
              unassigned request.
            </p>
            <div className="driver-list">
              <button
                type="button"
                className={`driver-card ${!booking.driverId ? "selected" : ""}`}
                onClick={() => setBooking({ ...booking, driverId: "" })}
              >
                <span className="driver-avatar neutral">A</span>
                <span className="driver-card-copy">
                  <strong>Auto-assign</strong>
                  <small>Send to the available driver queue</small>
                  <span className="driver-meta">Fastest matching</span>
                </span>
                {!booking.driverId && <span className="checkmark">✓</span>}
              </button>
              {drivers.map((driver) => (
                <DriverCard
                  key={driver.id}
                  driver={driver}
                  selected={String(booking.driverId) === String(driver.id)}
                  onSelect={(id) =>
                    setBooking({ ...booking, driverId: String(id) })
                  }
                />
              ))}
            </div>
            {selectedDriver && (
              <div className="selection-note">
                {selectedDriver.name} will receive this request first.
              </div>
            )}
          </section>
        </div>
      ) : (
        <section className="panel rides-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">RIDE HISTORY</span>
              <h2>Your rides</h2>
            </div>
            <button className="outline-button" onClick={load}>
              Refresh
            </button>
          </div>
          {rides.length ? (
            <div className="ride-list">
              {rides.map((ride) => (
                <RideCard
                  key={ride.id}
                  ride={ride}
                  onCancel={cancel}
                  onRate={rate}
                  onReassign={reassign}
                  drivers={drivers}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              title="No rides yet"
              text="Your requested rides and receipts will appear here."
              action={() => setTab("book")}
            />
          )}
        </section>
      )}
    </main>
  );
}

function DriverDashboard({ user, toast }) {
  const [profile, setProfile] = useState(null);
  const [requests, setRequests] = useState([]);
  const [rides, setRides] = useState([]);
  const [tab, setTab] = useState("requests");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    try {
      const [profileData, requestData, rideData] = await Promise.all([
        request("/driver/profile", {}, user.token),
        request("/driver/requests", {}, user.token),
        request("/driver/rides", {}, user.token),
      ]);
      setProfile(profileData);
      setRequests(requestData);
      setRides(rideData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user.token]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    const timer = setInterval(load, 7000);
    return () => clearInterval(timer);
  }, [load]);
  const toggle = async () => {
    try {
      const data = await request(
        "/driver/availability",
        { method: "PATCH", body: jsonBody({ online: !profile.isOnline }) },
        user.token,
      );
      setProfile({
        ...profile,
        isOnline: data.isOnline,
        availabilityStatus: data.availabilityStatus,
      });
      toast(data.message);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };
  const respond = async (id, action) => {
    try {
      await request(
        `/driver/rides/${id}/respond`,
        { method: "PATCH", body: jsonBody({ action }) },
        user.token,
      );
      toast(action === "accept" ? "Ride accepted." : "Request rejected.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  };
  const updateStatus = async (id, status) => {
    try {
      await request(
        `/driver/rides/${id}/status`,
        { method: "PATCH", body: jsonBody({ status }) },
        user.token,
      );
      toast(`Ride marked ${STATUS_LABELS[status]}.`);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };
  if (loading) return <Loading />;
  return (
    <main className="workspace">
      <div className="workspace-heading driver-heading">
        <div>
          <div className="eyebrow">DRIVER OPERATIONS</div>
          <h1>Good day, {user.name.split(" ")[0]}.</h1>
          <p className="muted">
            Manage your availability and keep every ride moving.
          </p>
        </div>
        <div className="availability-control">
          <StatusBadge
            status={profile?.availabilityStatus || "offline"}
            availability
          />
          <button
            className={`toggle ${profile?.isOnline ? "on" : ""}`}
            onClick={toggle}
          >
            <span />
            {profile?.isOnline ? "Online" : "Offline"}
          </button>
        </div>
      </div>
      {error && <div className="form-error page-error">{error}</div>}
      {profile?.verificationStatus !== "approved" && (
        <div className="notice-card">
          <strong>Account verification: {profile?.verificationStatus}</strong>
          <span>
            An administrator must approve your driver account before you can go
            online or accept rides.
          </span>
        </div>
      )}
      <div className="driver-stats">
        <Stat
          label="Today’s rides"
          value={rides.filter((ride) => ride.status === "completed").length}
        />
        <Stat
          label="Active ride"
          value={
            rides.some((ride) =>
              ["accepted", "arriving", "in_progress"].includes(ride.status),
            )
              ? "1"
              : "—"
          }
        />
        <Stat
          label="Rating"
          value={`★ ${Number(profile?.ratingAvg || 0).toFixed(1)}`}
        />
        <Stat label="EBIKE" value={profile?.vehicle?.name || "Unassigned"} />
      </div>
      <nav className="workspace-tabs">
        <button
          className={tab === "requests" ? "active" : ""}
          onClick={() => setTab("requests")}
        >
          Ride requests <span>{requests.length}</span>
        </button>
        <button
          className={tab === "rides" ? "active" : ""}
          onClick={() => setTab("rides")}
        >
          My rides <span>{rides.length}</span>
        </button>
        <button
          className={tab === "profile" ? "active" : ""}
          onClick={() => setTab("profile")}
        >
          Profile
        </button>
      </nav>
      {tab === "profile" ? (
        <DriverProfile
          profile={profile}
          token={user.token}
          toast={toast}
          onSaved={load}
        />
      ) : (
        <section className="panel rides-panel">
          {tab === "requests" ? (
            <>
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">INCOMING</span>
                  <h2>Ride requests</h2>
                </div>
                <button className="outline-button" onClick={load}>
                  Refresh
                </button>
              </div>
              {requests.length ? (
                <div className="ride-list">
                  {requests.map((ride) => (
                    <DriverRideCard
                      key={ride.id}
                      ride={ride}
                      onRespond={respond}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title={
                    profile?.isOnline
                      ? "Waiting for requests"
                      : "Go online to receive rides"
                  }
                  text={
                    profile?.isOnline
                      ? "New customer requests will appear here automatically."
                      : "Your account must be approved before you can receive requests."
                  }
                />
              )}
            </>
          ) : (
            <>
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">YOUR WORK</span>
                  <h2>Assigned rides</h2>
                </div>
                <button className="outline-button" onClick={load}>
                  Refresh
                </button>
              </div>
              {rides.length ? (
                <div className="ride-list">
                  {rides.map((ride) => (
                    <DriverRideCard
                      key={ride.id}
                      ride={ride}
                      onStatus={updateStatus}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No assigned rides"
                  text="Accepted and completed rides will be listed here."
                />
              )}
            </>
          )}
        </section>
      )}
    </main>
  );
}
function DriverRideCard({ ride, onRespond, onStatus }) {
  const next = {
    accepted: "arriving",
    arriving: "in_progress",
    in_progress: "completed",
  }[ride.status];
  return (
    <article className="ride-card driver-ride">
      <div className="ride-card-head">
        <div>
          <span className="ride-id">RIDE #{ride.id}</span>
          <h3>
            {ride.pickup_location} <span>→</span> {ride.destination}
          </h3>
        </div>
        <StatusBadge status={ride.status} />
      </div>
      <div className="ride-info-grid">
        <div>
          <small>Customer</small>
          <strong>{ride.fullname}</strong>
          <span>{ride.email}</span>
        </div>
        <div>
          <small>Schedule</small>
          <strong>{formatDate(ride.start_datetime)}</strong>
        </div>
        <div>
          <small>Fare</small>
          <strong>{formatMoney(ride.total_price)}</strong>
          <span>{ride.passengers} passenger(s)</span>
        </div>
      </div>
      <div className="ride-card-foot">
        <span className="muted">EBIKE: {ride.vehicle_name}</span>
        <div className="inline-actions">
          {ride.status === "requested" && onRespond && (
            <>
              <button
                className="danger-button"
                onClick={() => onRespond(ride.id, "reject")}
              >
                Reject
              </button>
              <button
                className="primary-button small"
                onClick={() => onRespond(ride.id, "accept")}
              >
                Accept ride
              </button>
            </>
          )}
          {next && onStatus && (
            <button
              className="primary-button small"
              onClick={() => onStatus(ride.id, next)}
            >
              Mark {STATUS_LABELS[next]}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
function DriverProfile({ profile, token, toast, onSaved }) {
  const [phone, setPhone] = useState(profile?.phone || "");
  const [bio, setBio] = useState(profile?.profileBio || "");
  const save = async (e) => {
    e.preventDefault();
    try {
      await request(
        "/driver/profile",
        { method: "PATCH", body: jsonBody({ phone, profileBio: bio }) },
        token,
      );
      toast("Profile updated.");
      onSaved();
    } catch (err) {
      toast(err.message, "error");
    }
  };
  return (
    <section className="panel profile-panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">DRIVER PROFILE</span>
          <h2>{profile?.name}</h2>
        </div>
        <StatusBadge
          status={profile?.verificationStatus || "pending_approval"}
          availability
        />
      </div>
      <form className="stack-form narrow-form" onSubmit={save}>
        <label>
          Phone number
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
        </label>
        <label>
          License number
          <input value={profile?.licenseNumber || ""} readOnly />
        </label>
        <label>
          Profile bio
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell customers a little about you"
          />
        </label>
        <div className="assigned-ebike large">
          Assigned EBIKE:{" "}
          <strong>{profile?.vehicle?.name || "Not assigned"}</strong>
          <small>
            {profile?.vehicle?.type ||
              "An administrator will assign your EBIKE."}
          </small>
        </div>
        <button className="primary-button">Save profile</button>
      </form>
    </section>
  );
}

function AdminDashboard({ user, toast }) {
  const [report, setReport] = useState(null);
  const [drivers, setDrivers] = useState([]);
  const [rides, setRides] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [tab, setTab] = useState("rides");
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try {
      const [reportData, driverData, rideData, vehicleData] = await Promise.all(
        [
          request("/admin/reports", {}, user.token),
          request("/admin/drivers", {}, user.token),
          request("/admin/rides", {}, user.token),
          request("/vehicles", {}, user.token),
        ],
      );
      setReport(reportData);
      setDrivers(driverData);
      setRides(rideData);
      setVehicles(vehicleData);
    } catch (err) {
      setError(err.message);
    }
  }, [user.token]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);
  const updateDriver = async (id, payload) => {
    try {
      await request(
        `/admin/drivers/${id}/status`,
        { method: "PATCH", body: jsonBody(payload) },
        user.token,
      );
      toast("Driver status updated.");
      load();
    } catch (err) {
      setError(err.message);
    }
  };
  const createDriver = async (payload) => {
    try {
      await request(
        "/admin/drivers",
        { method: "POST", body: jsonBody(payload) },
        user.token,
      );
      toast("Driver account created.");
      load();
    } catch (err) {
      setError(err.message);
    }
  };
  const assign = async (rideId, driverId) => {
    try {
      await request(
        `/admin/rides/${rideId}/assign`,
        { method: "PATCH", body: jsonBody({ driverId: Number(driverId) }) },
        user.token,
      );
      toast("Ride assigned.");
      load();
    } catch (err) {
      setError(err.message);
    }
  };
  const assignBike = async (driverId, vehicleId) => {
    try {
      await request(
        `/admin/drivers/${driverId}/vehicle`,
        {
          method: "PATCH",
          body: jsonBody({ vehicleId: vehicleId ? Number(vehicleId) : null }),
        },
        user.token,
      );
      toast("EBIKE assignment updated.");
      load();
    } catch (err) {
      setError(err.message);
    }
  };
  return (
    <main className="workspace admin-workspace">
      <div className="workspace-heading">
        <div>
          <div className="eyebrow">ADMIN OPERATIONS</div>
          <h1>Keep every ride moving.</h1>
          <p className="muted">
            Monitor customers, drivers, assignments, and revenue in one place.
          </p>
        </div>
        <div className="live-chip">
          <i /> System live
        </div>
      </div>
      {error && <div className="form-error page-error">{error}</div>}
      {report && (
        <div className="metric-grid">
          <Stat label="Customers" value={report.summary.totalCustomers} />
          <Stat label="Drivers" value={report.summary.totalDrivers} />
          <Stat
            label="Available drivers"
            value={report.summary.availableDrivers}
          />
          <Stat label="Busy drivers" value={report.summary.busyDrivers} />
          <Stat label="Total rides" value={report.summary.totalRides} />
          <Stat label="Completed" value={report.summary.completedRides} />
          <Stat label="Cancelled" value={report.summary.cancelledRides} />
          <Stat
            label="Recorded revenue"
            value={formatMoney(report.summary.recordedRevenue)}
          />
        </div>
      )}
      <nav className="workspace-tabs">
        <button
          className={tab === "rides" ? "active" : ""}
          onClick={() => setTab("rides")}
        >
          Ride operations <span>{rides.length}</span>
        </button>
        <button
          className={tab === "drivers" ? "active" : ""}
          onClick={() => setTab("drivers")}
        >
          Drivers <span>{drivers.length}</span>
        </button>
        <button
          className={tab === "vehicles" ? "active" : ""}
          onClick={() => setTab("vehicles")}
        >
          EBIKES <span>{vehicles.length}</span>
        </button>
        <button
          className={tab === "reports" ? "active" : ""}
          onClick={() => setTab("reports")}
        >
          Analytics
        </button>
      </nav>
      {tab === "rides" && (
        <AdminRides
          rides={rides}
          drivers={drivers}
          onAssign={assign}
          onRefresh={load}
        />
      )}
      {tab === "drivers" && (
        <AdminDrivers
          drivers={drivers}
          vehicles={vehicles}
          token={user.token}
          onUpdate={updateDriver}
          onAssignBike={assignBike}
          onCreate={createDriver}
        />
      )}
      {tab === "vehicles" && (
        <AdminVehicles
          vehicles={vehicles}
          token={user.token}
          toast={toast}
          onSaved={load}
        />
      )}
      {tab === "reports" && <AdminReports report={report} />}
    </main>
  );
}
function AdminRides({ rides, drivers, onAssign, onRefresh }) {
  return (
    <section className="panel table-panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">LIVE QUEUE</span>
          <h2>Ride operations</h2>
        </div>
        <button className="outline-button" onClick={onRefresh}>
          Refresh
        </button>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Ride</th>
              <th>Customer</th>
              <th>Schedule</th>
              <th>Driver</th>
              <th>Status</th>
              <th>Fare</th>
            </tr>
          </thead>
          <tbody>
            {rides.map((ride) => (
              <tr key={ride.id}>
                <td>
                  <strong>#{ride.id}</strong>
                  <small>
                    {ride.pickup_location} → {ride.destination}
                  </small>
                </td>
                <td>
                  {ride.fullname}
                  <small>{ride.passengers} passenger(s)</small>
                </td>
                <td>{formatDate(ride.start_datetime)}</td>
                <td>
                  {ride.driver ? (
                    ride.driver.name
                  ) : (
                    <select
                      value=""
                      onChange={(e) => onAssign(ride.id, e.target.value)}
                    >
                      <option value="">Assign driver</option>
                      {drivers
                        .filter((d) => d.availabilityStatus === "available")
                        .map((d) => (
                          <option value={d.id} key={d.id}>
                            {d.name}
                          </option>
                        ))}
                    </select>
                  )}
                </td>
                <td>
                  <StatusBadge status={ride.status} />
                </td>
                <td>{formatMoney(ride.total_price)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rides.length && (
          <EmptyState
            title="No rides found"
            text="New customer requests will appear here."
          />
        )}
      </div>
    </section>
  );
}
function AdminDrivers({ drivers, vehicles, onUpdate, onAssignBike, onCreate }) {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    licenseNumber: "",
  });
  const submit = async (event) => {
    event.preventDefault();
    await onCreate(form);
    setForm({
      name: "",
      email: "",
      password: "",
      phone: "",
      licenseNumber: "",
    });
  };
  return (
    <section className="panel table-panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">DRIVER MANAGEMENT</span>
          <h2>Drivers & availability</h2>
        </div>
      </div>
      <form className="driver-create-form" onSubmit={submit}>
        <input
          placeholder="Full name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
        />
        <input
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          required
        />
        <PasswordField
          minLength="8"
          placeholder="Temporary password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
        <input
          placeholder="Phone"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          required
        />
        <input
          placeholder="License number"
          value={form.licenseNumber}
          onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })}
          required
        />
        <button className="primary-button small">Add driver</button>
      </form>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Driver</th>
              <th>Verification</th>
              <th>Availability</th>
              <th>EBIKE</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {drivers.map((driver) => (
              <tr key={driver.id}>
                <td>
                  <strong>{driver.name}</strong>
                  <small>
                    {driver.email}
                    <br />★ {driver.ratingAvg.toFixed(1)} · {driver.totalRides}{" "}
                    rides
                  </small>
                </td>
                <td>
                  <StatusBadge
                    status={driver.verificationStatus}
                    availability
                  />
                </td>
                <td>
                  <StatusBadge
                    status={driver.availabilityStatus}
                    availability
                  />
                </td>
                <td>
                  <select
                    value={driver.vehicle?.id || ""}
                    onChange={(e) => onAssignBike(driver.id, e.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {vehicles.map((vehicle) => (
                      <option key={vehicle.id} value={vehicle.id}>
                        {vehicle.vehicle_name}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="table-actions">
                  {driver.verificationStatus !== "approved" && (
                    <button
                      className="primary-button tiny"
                      onClick={() =>
                        onUpdate(driver.id, {
                          verificationStatus: "approved",
                          availabilityStatus: "offline",
                        })
                      }
                    >
                      Approve
                    </button>
                  )}
                  {driver.verificationStatus === "approved" && (
                    <button
                      className="danger-button tiny"
                      onClick={() =>
                        onUpdate(driver.id, { availabilityStatus: "suspended" })
                      }
                    >
                      Suspend
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
function AdminVehicles({ vehicles, token, toast, onSaved }) {
  const [form, setForm] = useState({
    name: "",
    type: "Electric Bike",
    rate: "",
    status: "available",
  });
  const save = async (e) => {
    e.preventDefault();
    try {
      await request(
        "/admin/vehicles",
        {
          method: "POST",
          body: jsonBody({
            name: form.name,
            type: form.type,
            rate: Number(form.rate),
            status: form.status,
          }),
        },
        token,
      );
      setForm({
        name: "",
        type: "Electric Bike",
        rate: "",
        status: "available",
      });
      toast("EBIKE added.");
      onSaved();
    } catch (err) {
      toast(err.message, "error");
    }
  };
  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">FLEET CONTROL</span>
          <h2>EBIKE fleet</h2>
        </div>
      </div>
      <form className="inline-form" onSubmit={save}>
        <input
          placeholder="EBIKE name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
        />
        <input
          placeholder="Type"
          value={form.type}
          onChange={(e) => setForm({ ...form, type: e.target.value })}
          required
        />
        <input
          type="number"
          min="1"
          placeholder="PHP/hour"
          value={form.rate}
          onChange={(e) => setForm({ ...form, rate: e.target.value })}
          required
        />
        <button className="primary-button">Add EBIKE</button>
      </form>
      <div className="fleet-list">
        {vehicles.map((vehicle) => (
          <div className="fleet-row" key={vehicle.id}>
            <span className="fleet-icon">E</span>
            <div>
              <strong>{vehicle.vehicle_name}</strong>
              <small>
                {vehicle.vehicle_type} · {formatMoney(vehicle.price_per_hour)}
                /hour
              </small>
            </div>
            <StatusBadge status={vehicle.status} availability />
          </div>
        ))}
      </div>
    </section>
  );
}
function ReportPeriod({ title, rows }) {
  return (
    <div className="report-period">
      <h3>{title}</h3>
      {rows?.length ? (
        rows.map((item) => (
          <div className="report-row" key={`${title}-${String(item.period)}`}>
            <strong>{String(item.period).slice(0, 10)}</strong>
            <span>
              {item.rides} rides · {item.completedRides} completed ·{" "}
              {item.cancelledRides} cancelled
            </span>
            <b>{formatMoney(item.revenue)}</b>
          </div>
        ))
      ) : (
        <p className="muted">No activity in this period.</p>
      )}
    </div>
  );
}
function AdminReports({ report }) {
  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">PERFORMANCE</span>
          <h2>Ride analytics</h2>
        </div>
      </div>
      <div className="report-period-grid">
        <ReportPeriod title="Daily · last 30 days" rows={report?.daily} />
        <ReportPeriod title="Weekly · last 12 weeks" rows={report?.weekly} />
        <ReportPeriod title="Monthly · last 12 months" rows={report?.monthly} />
      </div>
    </section>
  );
}
function Stat({ label, value }) {
  return (
    <div className="stat-card">
      <small>{label}</small>
      <strong>{value}</strong>
    </div>
  );
}
function EmptyState({ title, text, action }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">◎</div>
      <h3>{title}</h3>
      <p>{text}</p>
      {action && (
        <button className="primary-button small" onClick={action}>
          Book a ride
        </button>
      )}
    </div>
  );
}
function Loading() {
  return (
    <main className="workspace">
      <div className="loading-state">
        <span className="spinner" />
        Loading your workspace…
      </div>
    </main>
  );
}

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("ebike_user") || "null");
    } catch {
      return null;
    }
  });
  const [sessionChecked, setSessionChecked] = useState(() => {
    try {
      const stored = JSON.parse(sessionStorage.getItem("ebike_user") || "null");
      return !stored?.token;
    } catch {
      return true;
    }
  });
  const [authMode, setAuthMode] = useState(null);
  const [toastState, setToastState] = useState(null);
  useEffect(() => {
    let active = true;
    let stored = null;
    try {
      stored = JSON.parse(sessionStorage.getItem("ebike_user") || "null");
    } catch {
      sessionStorage.removeItem("ebike_user");
    }
    if (!stored?.token) return () => {
      active = false;
    };

    request("/auth/me", {}, stored.token)
      .then((data) => {
        if (!active) return;
        const refreshed = { ...stored, ...data.user, token: stored.token };
        setUser(refreshed);
        sessionStorage.setItem("ebike_user", JSON.stringify(refreshed));
      })
      .catch(() => {
        if (!active) return;
        sessionStorage.removeItem("ebike_user");
        setUser(null);
      })
      .finally(() => {
        if (active) setSessionChecked(true);
      });

    return () => {
      active = false;
    };
  }, []);
  const toast = (message, type = "success") => {
    setToastState({ message, type });
    window.setTimeout(() => setToastState(null), 3500);
  };
  const login = (nextUser) => {
    setUser(nextUser);
    sessionStorage.setItem("ebike_user", JSON.stringify(nextUser));
    setAuthMode(null);
    toast(`Welcome, ${nextUser.name}.`);
  };
  const logout = () => {
    setUser(null);
    sessionStorage.removeItem("ebike_user");
    toast("You have been signed out.");
  };
  if (!sessionChecked) return <Loading />;
  return (
    <div className="app-shell">
      <Header
        user={user}
        onAuth={setAuthMode}
        onLogout={logout}
        onHome={() => (user ? undefined : setUser(null))}
      />
      {!user ? (
        <Landing onAuth={setAuthMode} />
      ) : user.role === "driver" ? (
        <DriverDashboard user={user} toast={toast} />
      ) : user.role === "admin" ? (
        <AdminDashboard user={user} toast={toast} />
      ) : (
        <CustomerDashboard user={user} toast={toast} />
      )}
      {authMode && (
        <AuthPanel
          mode={authMode}
          onModeChange={setAuthMode}
          onSuccess={login}
          onClose={() => setAuthMode(null)}
        />
      )}
      {toastState && (
        <div className={`toast toast-${toastState.type}`}>
          {toastState.message}
        </div>
      )}
    </div>
  );
}
