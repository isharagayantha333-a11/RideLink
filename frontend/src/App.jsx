import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  LayoutDashboard, Route, Users, Car, CreditCard,
  UserRound, ShieldCheck, Bell, MapPin, Wallet,
  FileText, Circle, X, CheckCircle2, AlertCircle,
  Plus, Pencil, Trash2, UserPlus, LocateFixed, Star,
  RefreshCw, LogOut, Activity
} from 'lucide-react';
import LoginPage from './LoginPage';
import GoogleMapPicker from './GoogleMapPicker';
import './style.css';

// Static realistic vehicle hero artwork served from the Vite public folder.
const HERO_VEHICLES_IMAGE = '/hero-vehicles.webp';

const API = {
  accounts: '/api/admin/accounts',
  login: '/api/auth/login',
  register: '/api/auth/register',
  drivers: '/api/drivers',
  vehicles: '/api/vehicles',
  rides: '/api/rides',
  payments: '/api/fare/payments',
  estimate: '/api/fare/estimate'
};

const NAV_BY_ROLE = {
  SUPER_ADMIN: [
    ['Overview', 'Overview'],
    ['Rides', 'Rides'],
    ['Drivers', 'Drivers'],
    ['Vehicles', 'Vehicles'],
    ['Payments', 'Payments'],
    ['Accounts', 'Accounts'],
    ['Verification', 'Verification'],
    ['Notifications', 'Notifications']
  ],
  ACCOUNT_ADMIN: [
  ['Overview', 'Overview'],
  ['Accounts', 'Accounts'],
  ['Notifications', 'Notifications']
],
  DRIVER_VEHICLE_ADMIN: [
    ['Drivers', 'Drivers'],
    ['Vehicles', 'Vehicles'],
    ['Verification', 'Verification'],
    ['Notifications', 'Notifications']
  ],
  RIDE_ADMIN: [
    ['Overview', 'Overview'],
    ['Rides', 'Rides'],
    ['Notifications', 'Notifications']
  ],
  
  FARE_PAYMENT_ADMIN: [
  ['Overview', 'Overview'],
  ['Payments', 'Payments'],
  ['Notifications', 'Notifications']
],
  PASSENGER: [['Rides', 'Rides'], ['Notifications', 'Notifications']],
  DRIVER: [['Rides', 'Rides'], ['GPS Location', 'GPS Location'], ['Earnings', 'Earnings'], ['Notifications', 'Notifications']],
VEHICLE_OWNER: [
  ['Overview', 'Overview'],
  ['Vehicles', 'Vehicles'],
  ['Documents', 'Documents'],
  ['Earnings', 'Earnings'],
  ['Notifications', 'Notifications']
]
};

const nav = NAV_BY_ROLE;
const ICON_BY_NAME = {
  Overview: LayoutDashboard,
  Rides: Route,
  Drivers: Users,
  Vehicles: Car,
  Payments: CreditCard,
  Accounts: UserRound,
  Verification: ShieldCheck,
  Notifications: Bell,
  'GPS Location': MapPin,
  Earnings: Wallet,
  Documents: FileText,
  'Total rides': Route,
  'Available drivers': Users,
  'Registered vehicles': Car,
  'Payment revenue': CreditCard,
  'Add driver': UserPlus,
  'Add vehicle': Car,
  'Record payment': CreditCard,
  'Create ride': Plus,
  'Refresh': RefreshCw,
  'Sign out': LogOut
};

function NavIcon({ name, size = 19 }) {
  const Icon = ICON_BY_NAME[name] || Circle;
  return <Icon size={size} strokeWidth={1.9} />;
}

async function request(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(localStorage.getItem('rl_token')
        ? { Authorization: `Bearer ${localStorage.getItem('rl_token')}` }
        : {}),
      ...(options.headers || {})
    }
  });

  const raw = await res.text();
  let data = null;

  try {
    data = raw ? JSON.parse(raw) : null;
  } catch {
    data = raw;
  }

  if (!res.ok) {
    throw new Error(
      data?.message ||
      data?.error ||
      raw ||
      `Request failed (${res.status})`
    );
  }

  return data;
}

const money = n =>
  new Intl.NumberFormat('en-LK', {
    style: 'currency',
    currency: 'LKR',
    maximumFractionDigits: 2
  }).format(Number(n || 0));

const dateValue = item => {
  const value =
    item.createdAt ||
    item.createdDate ||
    item.date ||
    item.paidAt ||
    item.timestamp;

  if (!value) return null;

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

function App() {
  const [page, setPage] = useState(() => {
    const savedRole = localStorage.getItem('rl_role') || '';
    const pages = NAV_BY_ROLE[savedRole] || [];

    return pages.length > 0 ? pages[0][0] : 'Overview';
  });

  const [data, setData] = useState({
    rides: [],
    drivers: [],
    vehicles: [],
    payments: [],
    accounts: []
  });

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const [modal, setModal] = useState('');
  const [form, setForm] = useState({});
  const [trackingRideId, setTrackingRideId] = useState('');

  const [token, setToken] = useState(
    localStorage.getItem('rl_token') || ''
  );

  const [user, setUser] = useState(
    localStorage.getItem('rl_user') || 'Admin'
  );

  const [role, setRole] = useState(
    localStorage.getItem('rl_role') || ''
  );

  const allowedPages = nav[role] || [];

  const load = useCallback(async () => {
    setBusy(true);
    setError('');

    const ACCESS = {
      PASSENGER: ['rides'],
      DRIVER: ['rides'],
      VEHICLE_OWNER: ['vehicles'],
      SUPER_ADMIN: ['rides', 'drivers', 'vehicles', 'payments', 'accounts'],
      ACCOUNT_ADMIN: ['accounts'],
      DRIVER_VEHICLE_ADMIN: ['drivers', 'vehicles'],
      RIDE_ADMIN: ['rides'],
      FARE_PAYMENT_ADMIN: ['payments']
    };

    const allowed = ACCESS[role] || [];

    const allJobs = [
      ['rides', role === 'PASSENGER' ? `/api/rides/passenger/${encodeURIComponent(localStorage.getItem('rl_user') || '')}` : API.rides],
      ['drivers', API.drivers],
      ['vehicles', role === 'VEHICLE_OWNER' ? '/api/platform/owners/vehicles/mine' : API.vehicles],
      ['payments', API.payments]
    ];

    const jobs = allJobs.filter(([key]) =>
      allowed.includes(key)
    );

    const next = {
      rides: [],
      drivers: [],
      vehicles: [],
      payments: [],
      accounts: []
    };

    let failedCount = 0;

    const results = await Promise.allSettled(
      jobs.map(([, url]) =>
        request(url, {
          headers: token
            ? { Authorization: `Bearer ${token}` }
            : {}
        })
      )
    );

    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        const value = result.value;
        next[jobs[index][0]] = Array.isArray(value) ? value : [];
      } else {
        failedCount++;
      }
    });

    if (allowed.includes('accounts') && token) {
      try {
        const accounts = await request(API.accounts, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        next.accounts = Array.isArray(accounts) ? accounts : [];
      } catch {
        failedCount++;
      }
    }

    setData(next);

    if (failedCount > 0) {
      setError(
        `${failedCount} service(s) could not be reached. Check the relevant Spring Boot service.`
      );
    }

    setBusy(false);
  }, [token, role]);

  useEffect(() => {
    if (token) {
      load();
    } else {
      setData({
        rides: [],
        drivers: [],
        vehicles: [],
        payments: [],
        accounts: []
      });
      setError('');
    }
  }, [token, load]);

  const counts = useMemo(() => ({
    rides: data.rides.length,
    drivers: data.drivers.length,
    vehicles: data.vehicles.length,
    payments: data.payments.length,

    activeDrivers: data.drivers.filter(
      x => ['AVAILABLE', 'ACTIVE'].includes(
        String(x.status || '').toUpperCase()
      )
    ).length,

    revenue: data.payments
      .filter(x => x.status === 'PAID')
      .reduce((sum, x) => sum + Number(x.amount || 0), 0),

    completedRides: data.rides.filter(
      x => x.status === 'COMPLETED'
    ).length,

    pendingRides: data.rides.filter(
      x => x.status === 'REQUESTED'
    ).length,

    cancelledRides: data.rides.filter(
      x => x.status === 'CANCELLED'
    ).length
  }), [data]);

  const rideStatuses = useMemo(() => {
    const statuses = [
      'REQUESTED',
      'ASSIGNED',
      'ACCEPTED',
      'IN_PROGRESS',
      'COMPLETED',
      'CANCELLED'
    ];

    return statuses.map(status => ({
      name: status.replace('_', ' '),
      value: data.rides.filter(
        ride => ride.status === status
      ).length
    }));
  }, [data.rides]);

  const revenueAnalytics = useMemo(() => {
    const days = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - i);

      days.push({
        date,
        label: date.toLocaleDateString('en', {
          weekday: 'short'
        }),
        amount: 0
      });
    }

    data.payments
      .filter(payment => payment.status === 'PAID')
      .forEach(payment => {
        const date = dateValue(payment);
        if (!date) return;

        const day = days.find(
          item => item.date.toDateString() === date.toDateString()
        );

        if (day) {
          day.amount += Number(payment.amount || 0);
        }
      });

    return days;
  }, [data.payments]);

  const maxRevenue = Math.max(
    ...revenueAnalytics.map(x => x.amount),
    1
  );

  const statusGradient = useMemo(() => {
    const colors = {
      REQUESTED: '#16a5e8',
      ASSIGNED: '#f2a900',
      ACCEPTED: '#8b70d6',
      IN_PROGRESS: '#0ca678',
      COMPLETED: '#007d58',
      CANCELLED: '#ef4444'
    };
    let cursor = 0;
    const segments = rideStatuses.map(item => {
      const start = cursor;
      cursor += counts.rides ? (item.value / counts.rides) * 100 : 0;
      return `${colors[item.name.replace(' ', '_')] || '#9aa59e'} ${start}% ${cursor}%`;
    });
    return counts.rides
      ? `conic-gradient(${segments.join(', ')})`
      : 'conic-gradient(#e8efeb 0% 100%)';
  }, [rideStatuses, counts.rides]);

  const filtered = rows =>
    rows.filter(item =>
      JSON.stringify(item)
        .toLowerCase()
        .includes(query.toLowerCase())
    );

  const open = (kind, item = {}) => {
    const defaults = {
      Driver: {
        name: '',
        email: '',
        phone: '',
        licenseNumber: '',
        vehicleId: '',
        status: 'AVAILABLE'
      },

      Vehicle: {
        make: '',
        model: '',
        vehicleNumber: '',
        type: '',
        year: '',
        driverId: '',
        status: 'AVAILABLE'
      },

      Ride: {
        passengerId: localStorage.getItem('rl_user_id') || localStorage.getItem('rl_user') || '',
        pickup: '',
        destination: '',
        pickupLatitude: '',
        pickupLongitude: '',
        distanceKm: '',
        fareEstimate: ''
      },

      Payment: {
        rideId: '',
        amount: ''
      },

      AdminAccount: {
        name: '',
        email: '',
        phone: '',
        password: '',
        role: 'ACCOUNT_ADMIN'
      }
    };

    setModal(kind);

    setForm({
      ...(defaults[kind] || {}),
      ...item
    });

    setError('');
  };

  const save = async e => {
    e?.preventDefault();

    try {
      setError('');

      if (modal === 'AdminAccount') {
        const body = {
          name: form.name,
          email: form.email,
          phone: form.phone,
          password: form.password,
          role: form.role
        };

        await request(API.accounts, {
          method: 'POST',
          body: JSON.stringify(body)
        });

        setModal('');
        setNotice('Admin account created successfully.');
        await load();

        return;
      }

      let url = '';
      let method = 'POST';
      let body = { ...form };

      const map = {
        Driver: API.drivers,
        Vehicle: API.vehicles,
        Ride: API.rides,
        Payment: API.payments
      };

      if (map[modal]) {
        url = map[modal];

        if (form.id) {
          url += `/${form.id}`;
          method = 'PUT';
        }
      }

      if (modal === 'Payment' && !form.rideId) {
        throw new Error('Ride ID is required');
      }

      if (modal === 'Ride' && !body.passengerId) {
        throw new Error(
          'Passenger ID is required. Register a passenger account first.'
        );
      }

      if (modal === 'Driver') {
        body.status = body.status || 'AVAILABLE';
      }

      if (modal === 'Payment') {
        body = {
          rideId: body.rideId,
          amount: Number(body.amount)
        };
      }

      if (modal === 'Ride') {
        if (body.distanceKm && Number(body.distanceKm) > 0) {
          const estimate = await request(API.estimate, { method: 'POST', body: JSON.stringify({ pickup: body.pickup, destination: body.destination, distanceKm: Number(body.distanceKm) }) });
          body.fareEstimate = estimate.estimatedFare;
        }
        body = {
          passengerId: body.passengerId,
          pickup: body.pickup,
          destination: body.destination,
          pickupLatitude: body.pickupLatitude ? Number(body.pickupLatitude) : null,
          pickupLongitude: body.pickupLongitude ? Number(body.pickupLongitude) : null,
          fareEstimate: body.fareEstimate ? Number(body.fareEstimate) : null
        };
      }

      await request(url, {
        method,
        body: JSON.stringify(body)
      });

      setModal('');
      setNotice(`${modal} saved successfully.`);
      await load();

    } catch (e) {
      setError(e.message);
    }
  };

  // DELETE RECORDS

  const remove = async (type, id) => {
    if (!confirm(`Delete this ${type.toLowerCase()} record?`)) {
      return;
    }

    const url =
      type === 'Driver'
        ? API.drivers
        : type === 'Vehicle'
          ? API.vehicles
          : '';

    if (!url) return;

    try {
      await request(`${url}/${id}`, {
        method: 'DELETE'
      });

      await load();
      setNotice(`${type} deleted successfully.`);

    } catch (e) {
      setError(e.message);
    }
  };

  // UPDATE RIDE STATUS

  const status = async (id, value) => {
    try {
      await request(`${API.rides}/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: value })
      });

      await load();
      setNotice('Ride status updated.');

    } catch (e) {
      setError(e.message);
    }
  };

  // ASSIGN DRIVER

  const assign = async id => {
    const driverId = prompt(
      'Enter the Driver ID to assign to this ride:'
    );

    if (!driverId) return;

    try {
      await request(`${API.rides}/${id}/assign`, {
        method: 'PATCH',
        body: JSON.stringify({ driverId })
      });

      await load();
      setNotice('Driver assigned successfully.');

    } catch (e) {
      setError(e.message);
    }
  };

  const rateRide = async ride => {
    const score = Number(prompt('Rate your ride from 1 to 5:'));
    if (!Number.isInteger(score) || score < 1 || score > 5) return;
    const comment = prompt('Optional review comment:') || '';
    try { await request('/api/ratings', { method:'POST', body: JSON.stringify({ rideId: ride.id, score, comment }) }); setNotice('Thank you for rating your ride.'); }
    catch (e) { setError(e.message); }
  };

  const payRide = async ride => {
    try {
      const amount = Number(ride.fareEstimate || 0);
      if (!amount || amount <= 0) throw new Error('This ride has no fare estimate. Ask the platform to calculate the fare before payment.');
      const payment = await request(API.payments, { method:'POST', body: JSON.stringify({ rideId: ride.id, amount, driverId: ride.driverId, ownerEmail: ride.ownerEmail }) });
      const session = await request(`${API.payments}/${payment.id}/checkout`, { method:'POST' });
      if (!session.url) throw new Error('Stripe did not return a checkout URL.');
      window.location.assign(session.url);
    } catch (e) { setError(e.message); }
  };

  const autoAssign = async id => {
    if (!navigator.geolocation) return setError('Geolocation is not supported by this browser.');
    navigator.geolocation.getCurrentPosition(async position => {
      try {
        await request(`${API.rides}/${id}/auto-assign?latitude=${position.coords.latitude}&longitude=${position.coords.longitude}`, { method: 'POST' });
        await load(); setNotice('Nearest available driver assigned successfully.');
      } catch (e) { setError(e.message); }
    }, () => setError('Location permission is required for automatic driver assignment.'));
  };

  // LOGIN

  const doRegister = async details => {
    try {
      await request(API.register, { method: 'POST', body: JSON.stringify(details) });
      await doLogin({ email: details.email, password: details.password });
    } catch (e) { setError(e.message); }
  };

  const doLogin = async credentials => {
    setError('');

    try {
      const result = await request(API.login, {
        method: 'POST',
        body: JSON.stringify(credentials)
      });

      if (!result?.token) {
        throw new Error(
          'Login failed. No authentication token received.'
        );
      }

      setToken(result.token);
      setRole(result.role || '');

      const userPages = NAV_BY_ROLE[result.role] || [];

      setPage(
        userPages.length > 0 ? userPages[0][0] : 'Overview'
      );

      if (result.role) {
        localStorage.setItem('rl_role', result.role);
      }

      localStorage.setItem('rl_token', result.token);
      localStorage.setItem('rl_user', credentials.email);
      localStorage.setItem('rl_user_id', result.accountId || result.id || '');

      setUser(credentials.email);
      setNotice('Successfully signed in.');

    } catch (e) {
      setError(e.message || 'Invalid email or password.');
    }
  };

  // LOGOUT

  const logout = () => {
    localStorage.removeItem('rl_role');
    setRole('');
    setToken('');

    localStorage.removeItem('rl_token');
    localStorage.removeItem('rl_user');
    localStorage.removeItem('rl_user_id');

    setUser('Admin');
    setNotice('Signed out successfully.');
  };

  // LOGIN PAGE

  if (!token) {
    return (
      <LoginPage
        onLogin={doLogin}
        onRegister={doRegister}
        error={error}
      />
    );
  }

  // DASHBOARD

  return (
    <div className="shell">

      {/* SIDEBAR */}

      <aside className="sidebar">

        <div className="brand">
          <div className="brand-icon">R</div>

          <div>
            <b>
              Ride<span>Link</span>
            </b>

            <small>SMART MOBILITY PLATFORM</small>
          </div>
        </div>

  

        <nav>
          {allowedPages.map(([name, icon]) => (
            <button
              key={name}
              className={page === name ? 'selected' : ''}
              onClick={() => setPage(name)}
            >
              <i><NavIcon name={name} /></i>
              {name}
              {page === name && <em />}
            </button>
          ))}
        </nav>

        <div className="side-bottom">
          <div className="pulse" />

          <div>
            <b>Microservices workspace</b>
            <small>4 services - MongoDB</small>
          </div>
        </div>

      </aside>

      {/* MAIN CONTENT */}

      <main className="main">

        {/* HEADER */}

        <header className="top">

          <div>
            

            <h1>
              {{
                overview: 'Overview',
                rides: 'Ride Management',
                drivers: 'Drivers',
                vehicles: 'Vehicles',
                payments: 'Payments',
                accounts: 'Accounts'
              }[page.toLowerCase()] || page}
            </h1>
          </div>

          <div className="top-actions">

            <input
              className="search"
              placeholder="Search records..."
              value={query}
              onChange={e => setQuery(e.target.value)}
            />

            <button
              className="ghost"
              onClick={load}
              disabled={busy}
            >
              {busy ? 'Loading...' : 'Refresh'}
            </button>

            <div className="avatar">
              {user.slice(0, 1).toUpperCase()}
            </div>

            <div className="user">
              <b>{user}</b>
              <small>Signed in</small>
            </div>

            <button
              className="ghost"
              onClick={logout}
            >
              Sign out
            </button>

          </div>

        </header>

        {/* NOTIFICATIONS */}

        {error && (
          <div className="alert error">
            <AlertCircle size={18} /> {error}
            <button aria-label="Dismiss error" onClick={() => setError('')}><X size={16} /></button>
          </div>
        )}

        {notice && (
          <div className="alert success">
            <CheckCircle2 size={18} /> {notice}
            <button aria-label="Dismiss notification" onClick={() => setNotice('')}><X size={16} /></button>
          </div>
        )}

        {/* PAGE CONTENT */}

        {page === 'Overview' ? (

          <>
          {role === 'VEHICLE_OWNER' ? (

  <>
   <section className="welcome ridelink-hero">

  <div className="welcome-content">

    <div className="eyebrow">
      <span className="hero-live-dot" />
      LIVE OPERATIONS
    </div>

    <h2>
      Hello, {role.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase())}!
      <span><Activity size={22} /></span>
    </h2>

    <h3 className="welcome-subtitle">
      Welcome to RideLink - Smart Mobility Platform
    </h3>

    <p>
      Monitor your operations and keep the city moving.
    </p>

    <button
      className="primary"
      onClick={() => open('Ride')}
    >
      <Plus size={17} />
      Create ride
    </button>

  </div>

  <div className="road-scene ridelink-city-scene">

    <div className="city-skyline">
      <div className="sky-building building-1" />
      <div className="sky-building building-2" />
      <div className="sky-building building-3" />
      <div className="sky-building building-4" />
      <div className="sky-building building-5" />
      <div className="sky-building building-6" />
      <div className="sky-tower" />
    </div>

    <div className="city-light city-light-one" />
    <div className="city-light city-light-two" />

    <div className="neon-road">
      <div className="neon-road-line" />
      <div className="neon-road-line road-line-two" />
    </div>

    <div className="vehicle-lane">

      <div className="rl-vehicle rl-car">
        <svg viewBox="0 0 190 100">
          <path d="M15 61 L28 37 Q34 27 48 25 L125 25 Q138 27 148 42 L169 58 L176 72 L12 72 Z" fill="#0879f9"/>
          <path d="M43 34 L75 32 L75 53 L29 53 Z" fill="#8ddcff"/>
          <path d="M84 32 L123 32 Q133 34 142 53 L84 53 Z" fill="#9be4ff"/>
          <path d="M12 61 L176 61 L180 72 L10 72 Z" fill="#0754bd"/>
          <circle cx="47" cy="73" r="15" fill="#07152b"/>
          <circle cx="47" cy="73" r="7" fill="#9ab8d5"/>
          <circle cx="143" cy="73" r="15" fill="#07152b"/>
          <circle cx="143" cy="73" r="7" fill="#9ab8d5"/>
          <path d="M165 58 L178 62 L176 68 L164 67 Z" fill="#e8faff"/>
        </svg>
      </div>

      <div className="rl-vehicle rl-tuk">
        <svg viewBox="0 0 130 120">
          <path d="M24 46 Q25 22 45 18 L89 18 Q108 22 109 46 L113 86 L18 86 Z" fill="#08b879"/>
          <path d="M39 29 L88 29 L96 52 L32 52 Z" fill="#9be9ff"/>
          <path d="M20 57 L111 57 L113 84 L18 84 Z" fill="#078653"/>
          <path d="M13 84 L117 84 L112 94 L17 94 Z" fill="#111f35"/>
          <circle cx="35" cy="96" r="12" fill="#07152b"/>
          <circle cx="35" cy="96" r="5" fill="#9bb9d2"/>
          <circle cx="99" cy="96" r="12" fill="#07152b"/>
          <circle cx="99" cy="96" r="5" fill="#9bb9d2"/>
          <circle cx="28" cy="66" r="5" fill="#fff1b2"/>
          <circle cx="102" cy="66" r="5" fill="#fff1b2"/>
        </svg>
      </div>

      <div className="rl-vehicle rl-bike">
        <svg viewBox="0 0 150 110">
          <circle cx="30" cy="80" r="21" fill="#07152b" stroke="#9dbbd6" strokeWidth="5"/>
          <circle cx="120" cy="80" r="21" fill="#07152b" stroke="#9dbbd6" strokeWidth="5"/>
          <path d="M30 80 L55 43 L80 80 L120 80 L94 43 L55 43" fill="none" stroke="#168cff" strokeWidth="8" strokeLinejoin="round"/>
          <path d="M55 43 L83 43 L96 31 L110 35" fill="none" stroke="#d9efff" strokeWidth="5"/>
          <path d="M53 42 L70 25 L95 28 L108 43 L83 50 Z" fill="#1267ed"/>
          <path d="M75 25 L88 14 L101 18 L96 29 Z" fill="#8bdfff"/>
        </svg>
      </div>

      <div className="rl-vehicle rl-van">
        <svg viewBox="0 0 180 110">
          <path d="M13 31 Q13 22 24 22 L126 22 Q140 22 147 37 L165 63 L168 82 L12 82 Z" fill="#dceeff"/>
          <path d="M25 31 L78 31 L78 57 L22 57 Z" fill="#77c9ef"/>
          <path d="M87 31 L124 31 Q134 32 142 57 L87 57 Z" fill="#83d8f7"/>
          <path d="M12 63 L167 63 L168 82 L12 82 Z" fill="#9dbbd7"/>
          <circle cx="43" cy="83" r="15" fill="#07152b"/>
          <circle cx="43" cy="83" r="7" fill="#a9c4dc"/>
          <circle cx="137" cy="83" r="15" fill="#07152b"/>
          <circle cx="137" cy="83" r="7" fill="#a9c4dc"/>
        </svg>
      </div>

    </div>

    <div className="vehicle-labels">
      <span>CAR</span>
      <span>TUK-TUK</span>
      <span>BIKE</span>
      <span>VAN</span>
    </div>

  </div>

</section>

    <section className="metrics">
      <div className="metric">
        <small>My Vehicles</small>
        <h2>{data.vehicles.length}</h2>
      </div>

      <div className="metric">
        <small>Approved Vehicles</small>
        <h2>{data.vehicles.filter(v => String(v.verificationStatus || '').toUpperCase() === 'APPROVED').length}</h2>
      </div>

      <div className="metric">
        <small>Pending Verification</small>
        <h2>{data.vehicles.filter(v => String(v.verificationStatus || '').toUpperCase() === 'PENDING').length}</h2>
      </div>
    </section>

    <section className="panel">
      <h3>My Vehicle Fleet</h3>

      <DataTable
        rows={data.vehicles}
        cols={['make', 'model', 'vehicleNumber', 'type', 'verificationStatus']}
      />
    </section>
  </>

) : role === 'RIDE_ADMIN' ? (
<>
  <section className="welcome">
    <div className="welcome-content">
      <div className="eyebrow">RIDE MANAGEMENT PORTAL</div>
      <h2>Welcome to RideLink!</h2>
      <h3 className="welcome-subtitle">Ride Operations Control Center</h3>
      <p>Monitor ride requests, manage ongoing trips and keep operations running smoothly.</p>
      <button className="primary" onClick={() => setPage('Rides')}>
        Manage Rides
      </button>
    </div>
  </section>

  <section className="metrics secondary-metrics">
    <article className="metric">
      <small>Total Rides</small>
      <strong>{counts.rides}</strong>
      <span>All ride records</span>
    </article>

    <article className="metric">
      <small>Active Rides</small>
      <strong>{data.rides.filter(r => ['ASSIGNED','ACCEPTED','IN_PROGRESS'].includes(String(r.status || '').toUpperCase())).length}</strong>
      <span>Currently in progress</span>
    </article>

    <article className="metric">
      <small>Pending Requests</small>
      <strong>{counts.pendingRides}</strong>
      <span>Waiting for assignment</span>
    </article>

    <article className="metric">
      <small>Completed Rides</small>
      <strong>{counts.completedRides}</strong>
      <span>Successfully completed</span>
    </article>
  </section>

  <section className="panel">
    <div className="panel-head">
      <div>
        <h3>Recent Ride Activity</h3>
        <p>Latest ride requests and status updates</p>
      </div>
      <button className="text-btn" onClick={() => setPage('Rides')}>
        View all rides
      </button>
    </div>

    <RideTable
      rows={data.rides.slice(-6).reverse()}
      onStatus={status}
      onAssign={assign}
      onAutoAssign={autoAssign}
      onPay={payRide}
      onRate={rateRide}
      onTrack={setTrackingRideId}
      role={role}
    />
  </section>

  <section className="panel quick">
    <div>
      <h3>Quick Actions</h3>
      <p>Access your ride management tools</p>
    </div>
    <div className="quick-actions">
      <button onClick={() => setPage('Rides')}>Manage Rides</button>
      <button onClick={() => setPage('Notifications')}>View Notifications</button>
    </div>
  </section>
</>
) : role === 'FARE_PAYMENT_ADMIN' ? (
  
  <>
  <section className="welcome">
    <div className="welcome-content">
      <div className="eyebrow">FARE & PAYMENT MANAGEMENT</div>
      <h2>Welcome to RideLink!</h2>
      <h3 className="welcome-subtitle">Fare Payment Control Center</h3>
      <p>Monitor transactions, manage payments and track platform revenue.</p>

      <button className="primary" onClick={() => setPage('Payments')}>
        Manage Payments
      </button>
    </div>
  </section>

  <section className="metrics secondary-metrics">
    <article className="metric">
      <small>Total Payments</small>
      <strong>{data.payments.length}</strong>
      <span>All transactions</span>
    </article>

    <article className="metric">
      <small>Successful Payments</small>
      <strong>
        {data.payments.filter(p => String(p.status || '').toUpperCase() === 'PAID').length}
      </strong>
      <span>Successfully completed</span>
    </article>

    <article className="metric">
      <small>Pending Payments</small>
      <strong>
        {data.payments.filter(p => String(p.status || '').toUpperCase() === 'PENDING').length}
      </strong>
      <span>Awaiting payment</span>
    </article>

    <article className="metric">
      <small>Total Revenue</small>
      <strong>
        {money(data.payments
          .filter(p => String(p.status || '').toUpperCase() === 'PAID')
          .reduce((sum, p) => sum + Number(p.amount || 0), 0))}
      </strong>
      <span>Successful transactions only</span>
    </article>
  </section>

  <section className="panel">
    <div className="panel-head">
      <div>
        <h3>Recent Payment Transactions</h3>
        <p>Latest payment activity</p>
      </div>
      <button className="text-btn" onClick={() => setPage('Payments')}>
        View All Payments
      </button>
    </div>

    <DataTable
      rows={data.payments.slice(-6).reverse()}
      cols={['rideId', 'amount', 'status', 'receiptNumber']}
    />
  </section>

  <section className="panel quick">
    <div>
      <h3>Quick Actions</h3>
      <p>Access your payment management tools.</p>
    </div>
    <div className="quick-actions">
      <button onClick={() => setPage('Payments')}>Manage Payments</button>
      <button onClick={() => setPage('Notifications')}>View Notifications</button>
    </div>
  </section>
</>
) : role === 'ACCOUNT_ADMIN' ? (

  <>
    <section className="welcome">
      <div className="welcome-content">
        <div className="eyebrow">ACCOUNT MANAGEMENT</div>

        <h2>Welcome to RideLink!</h2>

        <h3 className="welcome-subtitle">
          Account Administration Center
        </h3>

        <p>
          Manage registered users, monitor account activity
          and maintain platform security.
        </p>

        <button className="primary" onClick={() => setPage('Accounts')}>
          Manage Accounts
        </button>
      </div>
    </section>

    <section className="metrics secondary-metrics">
      <article className="metric">
        <small>Total Accounts</small>
        <strong>{data.accounts.length}</strong>
        <span>Registered platform accounts</span>
      </article>

      <article className="metric">
        <small>Active Accounts</small>
        <strong>
          {data.accounts.filter(a =>
            String(a.status || '').toUpperCase() === 'ACTIVE'
          ).length}
        </strong>
        <span>Currently active users</span>
      </article>

      <article className="metric">
        <small>Inactive Accounts</small>
        <strong>
          {data.accounts.filter(a =>
            String(a.status || '').toUpperCase() !== 'ACTIVE'
          ).length}
        </strong>
        <span>Accounts requiring attention</span>
      </article>

      <article className="metric">
        <small>Administrators</small>
        <strong>
          {data.accounts.filter(a =>
            String(a.role || '').includes('ADMIN')
          ).length}
        </strong>
        <span>Platform administrators</span>
      </article>
    </section>

    <section className="panel">
      <div className="panel-head">
        <div>
          <h3>Recent Registered Accounts</h3>
          <p>Latest account registrations</p>
        </div>

        <button className="text-btn" onClick={() => setPage('Accounts')}>
          View All Accounts
        </button>
      </div>

      <DataTable
        rows={data.accounts.slice(-6).reverse()}
        cols={['name', 'email', 'role', 'status']}
      />
    </section>

    <section className="panel quick">
      <div>
        <h3>Quick Actions</h3>
        <p>Access your account administration tools.</p>
      </div>

      <div className="quick-actions">
        <button onClick={() => setPage('Accounts')}>Manage Accounts</button>
        <button onClick={() => setPage('Notifications')}>View Notifications</button>
      </div>
    </section>
  </>

) : (
<>
  <section className="welcome">

              <div className="welcome-content">

                <div className="eyebrow">
                  LIVE OPERATIONS
                </div>

                <h2>
                  Hello, {role.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase())}! <span><Activity size={22} /></span>
                </h2>

                <h3 className="welcome-subtitle">Welcome to RideLink - Smart Mobility Platform</h3>
                <p>
                  Monitor your operations and keep the city moving.
                </p>

                <button
                  className="primary"
                  onClick={() => open('Ride')}
                >
                  Create ride
                </button>

              </div>

              {/* STATIC SMART MOBILITY HERO SCENE */}
              <div className="road-scene" aria-hidden="true">
                <div className="city city-one" />
                <div className="city city-two" />
                <div className="city city-three" />
                <div className="hero-road-glow" />
                <div className="hero-road-line" />
 
              </div>

            </section>

            {/* KPI CARDS */}

            <div className="metrics">

              {[
                ['Total rides', counts.rides, 'Total rides', 'mint'],
                ['Available drivers', counts.activeDrivers, 'Available drivers', 'blue'],
                ['Registered vehicles', counts.vehicles, 'Registered vehicles', 'violet'],
                ['Payment revenue', money(counts.revenue), 'Payment revenue', 'amber']
              ].map(([label, value, icon, color], index) => (

                <article
                  className="metric"
                  key={label}
                  style={{ animationDelay: `${index * 100}ms` }}
                >

                  <div className={`metric-icon ${color}`}>
                    <NavIcon name={label} size={23} />
                  </div>

                  <small>{label}</small>

                  <strong>{value}</strong>

                  <span>Live service data</span>

                </article>

              ))}

            </div>

            {/* REVENUE AND RIDE ANALYTICS */}

            <div className="grid-two">

              <section className="panel revenue-panel">

                <div className="panel-head">

                  <div>
                    <h3>Revenue Analytics</h3>
                    <p>Paid transactions - Last 7 days</p>
                  </div>

                  <span className="live">
                    LIVE DATA
                  </span>

                </div>

                <div className="chart-total">
                  {money(
                    revenueAnalytics.reduce(
                      (sum, item) => sum + item.amount,
                      0
                    )
                  )}

                  <small>
                    Recorded revenue in displayed period
                  </small>
                </div>

                <div className="revenue-chart line-chart">
                  <svg viewBox="0 0 700 170" preserveAspectRatio="none" role="img" aria-label="Paid revenue over the last seven days">
                    <defs>
                      <linearGradient id="revenueArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#20e6a5" stopOpacity=".38" />
                        <stop offset="100%" stopColor="#20e6a5" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    {[35, 75, 115, 155].map(y => <line key={y} x1="0" y1={y} x2="700" y2={y} className="chart-gridline" />)}
                    <polygon
                      points={`0,160 ${revenueAnalytics.map((day,index)=>`${8 + index * (684 / Math.max(revenueAnalytics.length - 1, 1))},${150 - (day.amount / maxRevenue) * 112}`).join(' ')} 700,160`}
                      fill="url(#revenueArea)"
                    />
                    <polyline
                      points={revenueAnalytics.map((day,index)=>`${8 + index * (684 / Math.max(revenueAnalytics.length - 1, 1))},${150 - (day.amount / maxRevenue) * 112}`).join(' ')}
                      fill="none" stroke="#20e6a5" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"
                    />
                    {revenueAnalytics.map((day,index)=><circle key={index} cx={8 + index * (684 / Math.max(revenueAnalytics.length - 1, 1))} cy={150 - (day.amount / maxRevenue) * 112} r="5" className="chart-point"><title>{day.label}: {money(day.amount)}</title></circle>)}
                  </svg>
                  <div className="chart-day-labels">{revenueAnalytics.map((day,index)=><span key={index}>{day.label}</span>)}</div>
                </div>

                {!data.payments.some(
                  p => p.status === 'PAID' && dateValue(p)
                ) && (
                  <p className="chart-note">
                    No dated payment records available for this period.
                  </p>
                )}

              </section>

              {/* RIDE STATUS */}

              <section className="panel status-panel">

                <div className="panel-head">

                  <div>
                    <h3>Ride Status Overview</h3>
                    <p>Current ride distribution</p>
                  </div>

                  <span className="live">
                    LIVE DATA
                  </span>

                </div>

                <div className="status-summary">
                  <div className="status-donut" style={{ background: statusGradient }}>
                    <div><strong>{counts.rides}</strong><span>Total Rides</span></div>
                  </div>
                  <div className="status-list">
                    {rideStatuses.map(item => (
                      <div className="status-legend-row" key={item.name}>
                        <span className={`legend-dot ${item.name.toLowerCase().replace(' ', '-')}`} />
                        <span>{item.name}</span>
                        <b>{item.value}</b>
                        <small>{counts.rides ? Math.round(item.value / counts.rides * 100) : 0}%</small>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="status-list">

                  {rideStatuses.map(item => {

                    const percentage = counts.rides
                      ? item.value / counts.rides * 100
                      : 0;

                    return (
                      <div
                        className="status-item"
                        key={item.name}
                      >

                        <div className="status-info">
                          <span>{item.name}</span>
                          <b>{item.value}</b>
                        </div>

                        <div className="status-track">

                          <div
                            className={`status-fill ${item.name.toLowerCase().replace(' ', '-')}`}
                            style={{
                              width: `${percentage}%`
                            }}
                          />

                        </div>

                      </div>
                    );
                  })}

                </div>

              </section>

            </div>

            {/* SECONDARY METRICS */}

            <div className="metrics secondary-metrics">

              <article className="metric">
                <small>Completed rides</small>
                <strong>{counts.completedRides}</strong>
                <span>Successfully completed</span>
              </article>

              <article className="metric">
                <small>Pending requests</small>
                <strong>{counts.pendingRides}</strong>
                <span>Waiting for assignment</span>
              </article>

              <article className="metric">
                <small>Cancelled rides</small>
                <strong>{counts.cancelledRides}</strong>
                <span>Cancelled requests</span>
              </article>

              <article className="metric">
                <small>Total payments</small>
                <strong>{counts.payments}</strong>
                <span>Payment records</span>
              </article>

            </div>

            {/* RECENT RIDES AND SERVICES */}

            <div className="grid-two">

              <section className="panel">

                <div className="panel-head">

                  <div>
                    <h3>Recent rides</h3>
                    <p>
                      Latest ride requests and status updates
                    </p>
                  </div>

                  <button
                    className="text-btn"
                    onClick={() => setPage('Rides')}
                  >
                    View all rides
                  </button>

                </div>

                <RideTable
                  rows={data.rides.slice(-6).reverse()}
                  onStatus={status}
                  onAssign={assign}
                  onAutoAssign={autoAssign}
                  onPay={payRide}
                  onRate={rateRide}
                  onTrack={setTrackingRideId}
                  role={role}
                />

              </section>

              {/* MICROSERVICES */}

              <section className="panel service-panel">

                <div className="panel-head">

                  <div>
                    <h3>Service architecture</h3>
                    <p>Connected backend modules</p>
                  </div>

                  <span className="live">
                    API STATUS
                  </span>

                </div>

                {[
                  [
                    'Account Service',
                    '8081',
                    'Authentication & profiles'
                  ],
                  [
                    'Driver & Vehicle Service',
                    '8082',
                    'Fleet and driver records'
                  ],
                  [
                    'Ride Management Service',
                    '8083',
                    'Ride lifecycle'
                  ],
                  [
                    'Fare & Payment Service',
                    '8084',
                    'Fare estimates and receipts'
                  ]
                ].map(item => (

                  <div
                    className="service-row"
                    key={item[0]}
                  >

                    <span className="service-dot" />

                    <div>
                      <b>{item[0]}</b>
                      <small>{item[2]}</small>
                    </div>

                    <code>{item[1]}</code>

                  </div>

                ))}

              </section>

            </div>

            {/* QUICK ACTIONS */}

            <section className="panel quick">

              <div>
                <h3>Quick actions</h3>
                <p>Manage your platform records</p>
              </div>

              <div className="quick-actions">

                <button onClick={() => open('Driver')}>
                  <><Plus size={16} /> Add driver</>
                </button>

                <button onClick={() => open('Vehicle')}>
                  <><Plus size={16} /> Add vehicle</>
                </button>

                <button onClick={() => open('Ride')}>
                  Create ride
                </button>

                <button onClick={() => open('Payment')}>
                  <><Plus size={16} /> Record payment</>
                </button>

              </div>

            </section>

            </>
          )}

          </>

        ) : (

          /* MANAGEMENT PAGES */

          <section className="panel page-panel">

            <div className="panel-head">

              <div>
                <h3>{page}</h3>

                <p>
                  Records served by the RideLink microservice APIs
                </p>
              </div>

              <div className="head-right">

                <span className="live">
                  API DATA
                </span>

                {(['Drivers','Vehicles','Rides','Payments'].includes(page) && !(role === 'VEHICLE_OWNER' && page === 'Vehicles')) && (
                  <button
                    className="primary"
                    onClick={() => open(page.slice(0, -1))}
                  >
                    <><Plus size={16} /> Add {page.slice(0, -1)}</>
                  </button>
                )}

                {page === 'Accounts' && role === 'SUPER_ADMIN' && (
                  <button
                    className="primary"
                    onClick={() => open('AdminAccount')}
                  >
                    <><UserPlus size={16} /> Create Admin</>
                  </button>
                )}

              </div>

            </div>

            {page === 'Rides' && (
              <>
                <RideTable
                  rows={filtered(data.rides)}
                  onStatus={status}
                  onAssign={assign}
                  onAutoAssign={autoAssign}
                  onPay={payRide}
                  onRate={rateRide}
                  onTrack={setTrackingRideId}
                  role={role}
                />
                {trackingRideId && <LiveTrackingPanel rideId={trackingRideId} request={request} onClose={() => setTrackingRideId('')} onError={setError} />}
              </>
            )}

            {page === 'Drivers' && (
              <DataTable
                rows={filtered(data.drivers)}
                cols={[
                  'name',
                  'email',
                  'phone',
                  'licenseNumber',
                  'vehicleId',
                  'status'
                ]}
                onDelete={id => remove('Driver', id)}
                onEdit={item => open('Driver', item)}
              />
            )}

            {page === 'Vehicles' && (
              <DataTable
                rows={filtered(data.vehicles)}
                cols={[
                  'make',
                  'model',
                  'vehicleNumber',
                  'type',
                  'year',
                  'driverId',
                  'status'
                ]}
                onDelete={id => remove('Vehicle', id)}
                onEdit={item => open('Vehicle', item)}
              />
            )}

            {page === 'Payments' && (
              <DataTable
                rows={filtered(data.payments)}
                cols={[
                  'rideId',
                  'amount',
                  'status',
                  'receiptNumber'
                ]}
                moneyKey="amount"
              />
            )}

            {page === 'Accounts' && (
              <DataTable
                rows={filtered(data.accounts)}
                cols={[
                  'name',
                  'email',
                  'phone',
                  'role',
                  'status'
                ]}
              />
            )}

            {page === 'GPS Location' && <DriverGpsPanel request={request} onError={setError} onNotice={setNotice} />}

            {page === 'Documents' && (
              <DocumentUploadPanel onError={setError} onNotice={setNotice} />
            )}

            {page === 'Verification' && (
              <VerificationPanel request={request} onError={setError} onNotice={setNotice} />
            )}

            {page === 'Notifications' && (
              <NotificationPanel request={request} role={role} onError={setError} onNotice={setNotice} />
            )}

            {page === 'Earnings' && (
              <section className="panel">
                <h3>Driver / owner earnings</h3>
                <p>View your paid-ride settlement totals.</p>
                <EarningsPanel request={request} role={role} onError={setError} />
              </section>
            )}

          </section>

        )}

        <footer>
          © 2026 RideLink · Smart Mobility Platform

          <span>
            Java 21 · Spring Boot · React · MongoDB
          </span>
        </footer>

      </main>

      {/* MODAL: Render outside the dashboard layout to avoid stacking/overflow issues */}

      {modal && createPortal(
        <div
          className="modal-overlay"
          role="presentation"
          onMouseDown={e => {
            if (e.target === e.currentTarget) setModal('');
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            background: 'rgba(3, 7, 17, 0.82)',
            backdropFilter: 'blur(8px)',
            overflowY: 'auto'
          }}
        >
          <div
            className="modal-box"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ridelink-modal-title"
            onMouseDown={e => e.stopPropagation()}
            style={{
              position: 'relative',
              zIndex: 100000,
              display: 'block',
              visibility: 'visible',
              opacity: 1,
              width: 'min(480px, 100%)',
              maxHeight: '90vh',
              overflowY: 'auto',
              margin: 'auto',
              padding: '27px',
              border: '1px solid rgba(255,255,255,.12)',
              borderRadius: '19px',
              background: '#131e32',
              color: '#ffffff',
              boxShadow: '0 25px 80px rgba(0,0,0,.55)'
            }}
          >
            <div className="modal-head">
              <div>
                <h2 id="ridelink-modal-title">
                  {form.id ? 'Update' : 'Add'} {modal}
                </h2>
                <p>Enter the required information below.</p>
              </div>

              <button
                type="button"
                className="close-btn"
                onClick={() => setModal('')}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={save}>
              {modal === 'Ride' && <GoogleMapPicker latitude={form.pickupLatitude} longitude={form.pickupLongitude} onPick={point => setForm(old => ({ ...old, pickupLatitude: point.latitude.toFixed(6), pickupLongitude: point.longitude.toFixed(6) }))} />}
              {Object.entries(form)
                .filter(([key]) =>
                  !['id', '_id', 'createdAt', 'updatedAt'].includes(key)
                )
                .map(([key, value]) => (
                  <Field
                    key={key}
                    label={key.replace(/([A-Z])/g, ' $1')}
                    type={key.toLowerCase().includes('password') ? 'password' : 'text'}
                    value={value ?? ''}
                    onChange={v =>
                      setForm(old => ({
                        ...old,
                        [key]: v
                      }))
                    }
                  />
                ))}

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setModal('')}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary"
                  disabled={busy}
                >
                  {busy
                    ? 'Saving...'
                    : form.id
                      ? 'Update'
                      : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* NOTIFICATIONS */}

      {error && (
        <div className="toast error-toast">
          <span><AlertCircle size={18} /></span>
          {error}
          <button aria-label="Dismiss error" onClick={() => setError('')}><X size={16} /></button>
        </div>
      )}

      {notice && (
        <div className="toast success-toast">
          <span><CheckCircle2 size={18} /></span>
          {notice}
          <button aria-label="Dismiss notification" onClick={() => setNotice('')}><X size={16} /></button>
        </div>
      )}

    </div>
  );
}


function LiveTrackingPanel({ rideId, request, onClose, onError }) {
 const [tracking,setTracking]=useState(null);
 useEffect(()=>{let active=true;const refresh=async()=>{try{const data=await request(`/api/rides/${rideId}/tracking`);if(active)setTracking(data);}catch(e){if(active)onError(e.message);}};refresh();const timer=setInterval(refresh,5000);return()=>{active=false;clearInterval(timer);};},[rideId]);
 const point=tracking?.driverLocation;
 return <section className="panel live-tracking-panel"><div className="panel-head"><div><h3>Live ride tracking</h3><p>Driver location refreshes every 5 seconds while this panel is open.</p></div><button className="ghost" onClick={onClose}>Close</button></div>{point?<><p>Latitude: {point.latitude} · Longitude: {point.longitude} · Last update: {new Date(point.updatedAt).toLocaleTimeString()}</p><iframe title="Driver live location" width="100%" height="300" style={{border:0,borderRadius:12}} loading="lazy" src={`https://maps.google.com/maps?q=${point.latitude},${point.longitude}&z=15&output=embed`}/></>:<p>Waiting for the driver's GPS location…</p>}</section>;
}

function DriverGpsPanel({ request, onError, onNotice }) {
 const [tracking,setTracking]=useState(false);const [driverId,setDriverId]=useState('');const [last,setLast]=useState('');const watch=React.useRef(null);
 const start=async()=>{try{const driver=await request('/api/drivers/me');setDriverId(driver.id);if(!navigator.geolocation)throw new Error('Geolocation is not supported.');watch.current=navigator.geolocation.watchPosition(async pos=>{try{await request(`/api/platform/drivers/${driver.id}/location`,{method:'PATCH',body:JSON.stringify({latitude:pos.coords.latitude,longitude:pos.coords.longitude})});setLast(new Date().toLocaleTimeString());}catch(e){onError(e.message);}},err=>onError(err.message),{enableHighAccuracy:true,maximumAge:5000,timeout:15000});setTracking(true);onNotice('Live GPS updates started. Keep this page open while online.');}catch(e){onError(e.message);}};
 const stop=()=>{if(watch.current!==null)navigator.geolocation.clearWatch(watch.current);watch.current=null;setTracking(false);onNotice('GPS updates stopped.');};
 useEffect(()=>()=>{if(watch.current!==null)navigator.geolocation.clearWatch(watch.current);},[]);
 return <section className="panel"><h3>Driver live GPS tracking</h3><p>Keep this page open while available. RideLink sends your current position to the backend as your GPS position changes. Locations older than two minutes are excluded from automatic assignment.</p><p>Driver profile: {driverId || 'Not loaded'} · Last update: {last || 'Not available'}</p>{tracking?<button className="secondary" onClick={stop}>Stop GPS updates</button>:<button className="primary" onClick={start}>Start live GPS updates</button>}</section>;
}

function DocumentUploadPanel({ onError, onNotice }) {
  const [file,setFile]=useState(null); const [type,setType]=useState('NIC'); const [items,setItems]=useState([]); const [documentVehicleId,setDocumentVehicleId]=useState('');
  const [owner,setOwner]=useState({name:'',phone:''}); const [ownerStatus,setOwnerStatus]=useState('Not registered');
  const [vehicle,setVehicle]=useState({make:'',model:'',vehicleNumber:'',type:'CAR',year:'',colour:'',seats:4});
  const [vehicles,setVehicles]=useState([]);
  const load=async()=>{try{const rows=await request('/api/platform/documents/mine');setItems(Array.isArray(rows)?rows:[]);}catch(e){onError(e.message);}try{const o=await request('/api/platform/owners/me');setOwner({name:o.name||'',phone:o.phone||''});setOwnerStatus(o.verificationStatus||'PENDING');}catch{}try{const v=await request('/api/platform/owners/vehicles/mine');setVehicles(Array.isArray(v)?v:[]);}catch{}};
  useEffect(()=>{load();},[]);
  const saveOwner=async()=>{try{const o=await request('/api/platform/owners/register',{method:'POST',body:JSON.stringify(owner)});setOwnerStatus(o.verificationStatus);onNotice('Owner profile submitted for verification.');}catch(e){onError(e.message);}};
  const addVehicle=async()=>{try{const v=await request('/api/platform/owners/vehicles',{method:'POST',body:JSON.stringify({...vehicle,year:Number(vehicle.year),seats:Number(vehicle.seats)})});setVehicles(old=>[...old,v]);onNotice('Vehicle submitted for verification.');}catch(e){onError(e.message);}};
  const upload=async()=>{if(!file)return onError('Select a document first.');const body=new FormData();body.append('documentType',type);if(documentVehicleId)body.append('vehicleId',documentVehicleId);body.append('file',file);try{const res=await fetch('/api/platform/documents',{method:'POST',headers:{Authorization:`Bearer ${localStorage.getItem('rl_token')}`},body});const raw=await res.text();let data=null;try{data=raw?JSON.parse(raw):null;}catch{data={message:raw};}if(!res.ok)throw new Error(data?.message||data?.error||'Upload failed');onNotice('Document uploaded for verification.');setFile(null);load();}catch(e){onError(e.message);}};
  return <section className="panel"><h3>Vehicle owner profile</h3><p>Submit your owner details. Fleet administrators must approve your profile before you can register vehicles.</p><div className="document-upload-controls"><input value={owner.name} placeholder="Owner full name" onChange={e=>setOwner(o=>({...o,name:e.target.value}))}/><input value={owner.phone} placeholder="Phone number" onChange={e=>setOwner(o=>({...o,phone:e.target.value}))}/><button className="primary" onClick={saveOwner}>Save owner profile</button><b>Status: {ownerStatus}</b></div><h3>Register a vehicle</h3><div className="document-upload-controls">{Object.entries(vehicle).map(([key,value])=><input key={key} placeholder={key} value={value} onChange={e=>setVehicle(v=>({...v,[key]:e.target.value}))}/>)}<button className="primary" onClick={addVehicle}>Submit vehicle</button></div><DataTable rows={vehicles} cols={['make','model','vehicleNumber','type','verificationStatus']}/><h3>Secure document upload</h3><p>NIC, driving licence, insurance, revenue licence or vehicle registration. PDF, JPG or PNG · maximum 10 MB.</p><div className="document-upload-controls"><select value={type} onChange={e=>setType(e.target.value)}><option>NIC</option><option>DRIVING_LICENSE</option><option>VEHICLE_INSURANCE</option><option>REVENUE_LICENSE</option><option>VEHICLE_REGISTRATION</option></select><input value={documentVehicleId} onChange={e=>setDocumentVehicleId(e.target.value)} placeholder="Optional vehicle ID"/><input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={e=>setFile(e.target.files?.[0]||null)}/><button className="primary" onClick={upload}>Upload document</button></div><DataTable rows={items} cols={['documentType','originalFileName','verificationStatus','uploadedAt']}/></section>;
}

function NotificationPanel({ request, role, onError, onNotice }) {
 const [rows,setRows]=useState([]); const [form,setForm]=useState({recipientEmail:'',title:'',message:'',type:'INFO'});
 const load=async()=>{try{const data=await request('/api/platform/notifications');setRows(Array.isArray(data)?data:[]);}catch(e){onError(e.message);}};useEffect(()=>{load();},[]);
 const mark=async id=>{try{await request(`/api/platform/notifications/${id}/read`,{method:'PATCH'});load();}catch(e){onError(e.message);}};
 const send=async()=>{try{await request('/api/platform/notifications',{method:'POST',body:JSON.stringify(form)});setForm({recipientEmail:'',title:'',message:'',type:'INFO'});await load();onNotice('Notification sent.');}catch(e){onError(e.message);}};
 return <section className="panel"><h3>In-app notifications</h3>{['SUPER_ADMIN','DRIVER_VEHICLE_ADMIN'].includes(role)&&<div className="document-upload-controls"><input placeholder="Recipient account email" value={form.recipientEmail} onChange={e=>setForm(v=>({...v,recipientEmail:e.target.value}))}/><input placeholder="Title" value={form.title} onChange={e=>setForm(v=>({...v,title:e.target.value}))}/><input placeholder="Message" value={form.message} onChange={e=>setForm(v=>({...v,message:e.target.value}))}/><button className="primary" onClick={send}>Send notification</button></div>}<div className="notification-list">{rows.map(row=><article key={row.id} className="notification-item"><div><b>{row.title}</b><p>{row.message}</p><small>{new Date(row.createdAt).toLocaleString()} · {row.type}</small></div>{!row.read&&<button className="ghost" onClick={()=>mark(row.id)}>Mark read</button>}</article>)}{!rows.length&&<p>No notifications yet.</p>}</div></section>;
}

function VerificationPanel({ request, onError, onNotice }) {
  const [owners, setOwners] = useState([]);
  const [docs, setDocs] = useState([]);
  const [vehicles, setVehicles] = useState([]);

  const load = async () => {
    try {
      const [o, d, v] = await Promise.all([
        request('/api/platform/owners'),
        request('/api/platform/documents'),
        request('/api/vehicles')
      ]);

      setOwners(o || []);
      setDocs(d || []);
      setVehicles((v || []).filter(x => x.ownerEmail));
    } catch (e) {
      onError(e.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const update = async (path, status) => {
    try {
      await request(`${path}?status=${status}`, {
        method: 'PATCH'
      });

      onNotice(`Verification status changed to ${status}.`);
      await load();
    } catch (e) {
      onError(e.message);
    }
  };

  const actions = (path) => (
    <div className="verification-actions">
      <button onClick={() => update(path, 'APPROVED')}>Approve</button>
      <button onClick={() => update(path, 'REJECTED')}>Reject</button>
    </div>
  );

  return (
    <section className="panel verification-panel">

      <h3>Owner Verification</h3>

      {owners.map(o => (
        <div className="verification-row owner-verification-card" key={o.id}>
          <div className="vehicle-verification-details">
            <h4>{o.name || 'Unknown Owner'}</h4>
            <div className="vehicle-info-grid">
              <p><strong>Email:</strong> {o.accountEmail || 'N/A'}</p>
              <p><strong>Phone:</strong> {o.phone || 'N/A'}</p>
              <p><strong>Owner ID:</strong> {o.id}</p>
            </div>
            <span>{o.verificationStatus || 'UNKNOWN'}</span>
          </div>
          {actions(`/api/platform/owners/${o.id}/verify`)}
        </div>
      ))}

      <h3>Vehicle Verification</h3>

      {vehicles.map(v => (
        <div className="verification-row vehicle-verification-card" key={v.id}>
          <div className="vehicle-verification-details">
            <h4>{v.make} {v.model}</h4>

            <div className="vehicle-info-grid">
              <p><strong>Vehicle Number:</strong> {v.vehicleNumber}</p>
              <p><strong>Vehicle Type:</strong> {v.type}</p>
              <p><strong>Year:</strong> {v.year}</p>
              <p><strong>Colour:</strong> {v.colour}</p>
              <p><strong>Seats:</strong> {v.seats}</p>
              <p><strong>Owner Email:</strong> {v.ownerEmail || 'N/A'}</p>
              <p><strong>Driver ID:</strong> {v.driverId || 'Not Assigned'}</p>
              <p><strong>Status:</strong> {v.status}</p>
            </div>

            <span>{v.verificationStatus || 'UNKNOWN'}</span>
          </div>

          {actions(`/api/platform/owners/vehicles/${v.id}/verify`)}
        </div>
      ))}

      <h3>Document Verification</h3>

      {docs.map(d => (
        <div className="verification-row document-verification-card" key={d.id}>
          <div className="vehicle-verification-details">
            <h4>{d.documentType || 'Document'}</h4>
            <p><strong>File:</strong> {d.originalFileName}</p>
            <p><strong>Owner:</strong> {d.ownerEmail}</p>
            <p><strong>Status:</strong> {d.verificationStatus}</p>
          </div>

          <div>
            {actions(`/api/platform/documents/${d.id}/verify`)}

            <button onClick={async () => {
              try {
                const res = await fetch(
                  `/api/platform/documents/${d.id}/download`,
                  {
                    headers: {
                      Authorization: `Bearer ${localStorage.getItem('rl_token')}`
                    }
                  }
                );

                if (!res.ok) throw new Error('Download failed');

                const blob = await res.blob();
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');

                a.href = url;
                a.download = d.originalFileName || 'document';
                a.click();

                setTimeout(() => URL.revokeObjectURL(url), 1000);
              } catch (e) {
                onError(e.message);
              }
            }}>
              Download
            </button>
          </div>
        </div>
      ))}

    </section>
  );
}
function EarningsPanel({ request, role, onError }) {
 const [driverId,setDriverId]=useState(''); const [data,setData]=useState(null);
 const load=async()=>{try{if(role==='VEHICLE_OWNER'){setData(await request('/api/fare/earnings/owner/me'));}else{const driver=await request('/api/drivers/me');setDriverId(driver.id);setData(await request(`/api/fare/earnings/${encodeURIComponent(driver.id)}`));}}catch(e){onError(e.message);}};
 useEffect(()=>{load();},[]);
 return <div className="earnings-panel">{role!=='VEHICLE_OWNER'&&<span>Driver profile: {driverId || 'Loading…'}</span>}<button className="primary" onClick={load}>Refresh earnings</button>{data&&<div className="earnings-grid"><div><small>Gross revenue</small><b>{money(data.grossRevenue)}</b></div><div><small>Driver earnings</small><b>{money(data.driverEarnings ?? data.ownerEarnings)}</b></div><div><small>Platform commission</small><b>{money(data.platformCommission)}</b></div><div><small>Paid transactions</small><b>{data.completedPayments}</b></div></div>}</div>;
}

/* FORM FIELD */

function Field({
  label,
  value,
  onChange,
  type = 'text'
}) {
  return (
    <label className="field">
      <span>{label}</span>

      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={`Enter ${label.toLowerCase()}`}
      />
    </label>
  );
}


/* RIDE TABLE */

function RideTable({
  rows = [],
  onStatus,
  onAssign,
  onAutoAssign,
  onPay,
  onRate,
  onTrack,
  role
}) {
  if (!rows.length) {
    return (
      <div className="empty-state">
        <span><Route size={24} /></span>
        <h3>No rides found</h3>
        <p>Ride records will appear here.</p>
      </div>
    );
  }

  return (
    <div className="table-wrap ride-table-wrap">
      <table className="ride-table">
        <thead>
          <tr>
            <th>Ride ID</th>
            <th>Pickup</th>
            <th>Destination</th>
            <th>Fare</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {rows.map((ride, index) => {
            const id = ride.id || ride._id;

            return (
              <tr key={id || index}>
                <td>
                  <strong>
                    #{String(id || index + 1).slice(-6)}
                  </strong>
                </td>

                <td>
                  {ride.pickupLocation || ride.pickup || '—'}
                </td>

                <td>
                  {ride.destination || ride.dropoffLocation || '—'}
                </td>

                <td>
                  {money(ride.fareEstimate ?? ride.fare ?? ride.amount ?? 0)}
                </td>

                <td>
                  <span
                    className={`badge ${String(
                      ride.status || 'PENDING'
                    ).toLowerCase().replaceAll('_', '-')}`}
                  >
                    {ride.status || 'PENDING'}
                  </span>
                </td>

                <td>
                  <div className="table-actions">
                    {['SUPER_ADMIN','RIDE_ADMIN','DRIVER'].includes(role) && (
                      <select value={ride.status || 'REQUESTED'} onChange={e => onStatus(id, e.target.value)}>
                        {(role === 'DRIVER' ? ['ASSIGNED','ACCEPTED','IN_PROGRESS','COMPLETED'] : ['REQUESTED','ASSIGNED','ACCEPTED','IN_PROGRESS','COMPLETED','CANCELLED']).map(status => <option key={status} value={status}>{status}</option>)}
                      </select>
                    )}
                    {['SUPER_ADMIN','RIDE_ADMIN'].includes(role) && <button className="icon-btn" title="Assign driver manually" onClick={() => onAssign(id)}><UserPlus size={16} /></button>}
                    {role === 'PASSENGER' && ride.status === 'REQUESTED' && <button className="icon-btn" title="Find nearest driver" onClick={() => onAutoAssign(id)}><LocateFixed size={16} /></button>}
                    {role === 'PASSENGER' && ['ASSIGNED','ACCEPTED','IN_PROGRESS'].includes(ride.status) && <button className="icon-btn" title="Track driver" onClick={() => onTrack(id)}>Track</button>}
                    {role === 'PASSENGER' && ride.status === 'COMPLETED' && <><button className="icon-btn" title="Pay for ride" onClick={() => onPay(ride)}>Pay</button><button className="icon-btn" title="Rate ride" onClick={() => onRate(ride)}><Star size={16} /></button></>}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}


/* GENERAL DATA TABLE */

function DataTable({
  rows = [],
  cols = [],
  onDelete,
  onEdit,
  moneyKey
}) {
  if (!rows.length) {
    return (
      <div className="empty-state">
        <span><FileText size={24} /></span>
        <h3>No records found</h3>
        <p>There are currently no records to display.</p>
      </div>
    );
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {cols.map(col => (
              <th key={col}>
                {col.replace(/([A-Z])/g, ' $1')}
              </th>
            ))}

            {(onEdit || onDelete) && (
              <th>Actions</th>
            )}
          </tr>
        </thead>

        <tbody>
          {rows.map((item, index) => {
            const id = item.id || item._id;

            return (
              <tr key={id || index}>
                {cols.map(col => (
                  <td key={col}>
                    {col === moneyKey
                      ? money(item[col])
                      : typeof item[col] === 'object'
                        ? JSON.stringify(item[col] ?? '')
                        : item[col] ?? '—'}
                  </td>
                ))}

                {(onEdit || onDelete) && (
                  <td>
                    <div className="table-actions">
                      {onEdit && (
                        <button
                          className="icon-btn"
                          onClick={() => onEdit(item)}
                          title="Edit"
                        >
                          <Pencil size={16} />
                        </button>
                      )}

                      {onDelete && (
                        <button
                          className="icon-btn delete-btn"
                          onClick={() => onDelete(id)}
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default App;

