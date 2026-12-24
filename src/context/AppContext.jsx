import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { INITIAL_CATEGORIES, SERVICE_AREAS } from '../data/devSeedData';
import {
  adminApi,
  authApi,
  bookingsApi,
  categoriesApi,
  clearAuthToken,
  getAuthToken,
  notificationsApi,
  professionalsApi,
  setAuthToken,
} from '../api/takumiApi';

const AppContext = createContext(null);

const BACKEND_ROLE_TO_UI = {
  CUSTOMER: 'customer',
  PROFESSIONAL: 'worker',
  ADMIN: 'admin',
};

const toUiStatus = (status) => {
  if (status === 'ON_THE_WAY') return 'ON THE WAY';
  if (status === 'IN_PROGRESS') return 'IN PROGRESS';
  return status || 'REQUESTED';
};

const toApiStatus = (status) => {
  if (status === 'ON THE WAY') return 'ON_THE_WAY';
  if (status === 'IN PROGRESS') return 'IN_PROGRESS';
  return String(status || '').trim().toUpperCase().replace(/\s+/g, '_');
};

const mapCategoryFromApi = (cat) => {
  const slug = cat.slug || String(cat.categoryName || '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const meta = INITIAL_CATEGORIES.find((c) => c.id === slug);
  return {
    id: slug,
    backendId: cat.categoryId,
    name: cat.categoryName,
    icon: cat.icon || meta?.icon || 'wrench',
    artwork: meta?.artwork || null,
    startingPrice: Number(cat.startingPrice ?? meta?.startingPrice ?? 299),
    description: cat.description || meta?.description || '',
    workTypes: meta?.workTypes || ['General inspection & repair'],
    active: cat.isActive !== false,
  };
};

const mapUserFromApi = (u, extra = {}) => ({
  id: String(u.userId),
  userId: u.userId,
  role: BACKEND_ROLE_TO_UI[u.role] || 'customer',
  backendRole: u.role,
  name: u.fullName,
  email: u.email,
  phone: u.phone,
  defaultAddress: u.defaultAddress || '',
  defaultArea: u.defaultArea || SERVICE_AREAS[0]?.name || 'Indiranagar',
  defaultPin: u.defaultPostalCode || SERVICE_AREAS[0]?.pin || '560038',
  ...extra,
});

const mapProfessionalFromApi = (p) => ({
  id: String(p.professionalId),
  professionalId: p.professionalId,
  userId: p.userId,
  name: p.fullName,
  email: p.email,
  phone: p.phone,
  trade: p.tradeSlug || 'electrician',
  categoryName: p.categoryName || '',
  experienceYears: p.experienceYears ?? 0,
  area: p.area || 'Bengaluru',
  pinCode: p.postalCode || '560038',
  bio: p.bio || '',
  applicationStatus: p.verificationStatus || 'PENDING',
  accountStatus: p.accountStatus || 'PENDING',
  adminNote: p.adminNote || '',
  profilePhotoUrl: p.profilePhotoUrl || null,
  rating: p.averageRating != null ? Number(p.averageRating) : null,
  totalReviews: p.totalReviews ?? 0,
  jobsCompleted: p.jobsCompleted ?? 0,
  appliedDate: p.createdAt ? String(p.createdAt).slice(0, 10) : '',
  reviews: [],
});

const mapBookingFromApi = (b, categories) => {
  const cat = categories.find((c) => c.backendId === b.categoryId);
  return {
    id: String(b.bookingId),
    bookingId: b.bookingId,
    ticketNumber: b.ticketNumber,
    startOtp: b.startOtp || null,
    otpVerified: Boolean(b.otpVerified),
    customerId: String(b.customerId),
    customerName: b.customerName,
    categoryId: cat?.id || String(b.categoryId),
    backendCategoryId: b.categoryId,
    categoryName: b.categoryName,
    workType: b.workType,
    description: b.description || '',
    photos: [],
    address: b.serviceAddress,
    landmark: b.landmark || '',
    area: b.area || '',
    pinCode: b.postalCode || '',
    date: b.scheduledDate,
    timeSlot: b.timeSlot,
    priceEstimate: Number(b.estimatedPrice ?? 0),
    finalPrice: b.finalPrice != null ? Number(b.finalPrice) : null,
    status: toUiStatus(b.status),
    workerId: b.professionalId != null ? String(b.professionalId) : null,
    workerName: b.professionalName || null,
    createdAt: b.createdAt,
    acceptedAt: b.acceptedAt,
    completedAt: b.completedAt,
    timeline: (b.timeline || []).map((t) => ({
      status: toUiStatus(t.newStatus),
      at: t.createdAt,
      note: t.note || '',
    })),
    quotes: b.quotes || [],
    review: null,
  };
};

const mapNotificationFromApi = (n) => ({
  id: String(n.notificationId),
  role: BACKEND_ROLE_TO_UI[n.targetRole] || 'customer',
  title: n.title,
  message: n.message,
  at: n.createdAt,
  read: Boolean(n.isRead),
  link: n.linkUrl || '/',
});

const mapAuditFromApi = (l) => ({
  id: String(l.auditLogId),
  at: l.createdAt,
  actor: l.actorLabel,
  action: l.actionType,
  target: l.entityId,
  summary: l.summary,
});

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [categories, setCategories] = useState(INITIAL_CATEGORIES);
  const [workers, setWorkers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [auditLog, setAuditLog] = useState([]);
  const [rejectedBookingIdsByWorker, setRejectedBookingIdsByWorker] = useState({});
  const [authReady, setAuthReady] = useState(false);
  const [toasts, setToasts] = useState([]);
  const toastTimers = useRef({});

  useEffect(() => {
    const timers = toastTimers.current;
    return () => {
      Object.values(timers).forEach((t) => clearTimeout(t));
    };
  }, []);

  const dismissToast = useCallback((id) => {
    if (toastTimers.current[id]) {
      clearTimeout(toastTimers.current[id]);
      delete toastTimers.current[id];
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (title, message = '', tone = 'info', duration = 4200) => {
      const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [{ id, title, message, tone }, ...prev.slice(0, 3)]);
      toastTimers.current[id] = setTimeout(() => dismissToast(id), duration);
    },
    [dismissToast]
  );

  const refreshWorkerProfile = useCallback(async () => {
    if (!getAuthToken()) return null;
    try {
      const pro = await professionalsApi.getMe();
      const mapped = mapProfessionalFromApi(pro);
      setWorkers([mapped]);
      setUser((prev) =>
        prev
          ? {
              ...prev,
              professionalId: mapped.professionalId,
              applicationStatus: mapped.applicationStatus,
              accountStatus: mapped.accountStatus,
            }
          : prev
      );
      return mapped;
    } catch (err) {
      if (err?.status === 401) {
        clearAuthToken();
        setUser(null);
      }
      return null;
    }
  }, []);

  const hydrateForUser = useCallback(async (mappedUser, activeCategories) => {
    if (!mappedUser) return mappedUser;
    try {
      const notifs = await notificationsApi.list().catch(() => []);
      setNotifications(Array.isArray(notifs) ? notifs.map(mapNotificationFromApi) : []);

      if (mappedUser.role === 'customer') {
        const myBookings = await bookingsApi.my();
        setBookings(myBookings.map((b) => mapBookingFromApi(b, activeCategories)));
        return mappedUser;
      } else if (mappedUser.role === 'worker') {
        const pro = await professionalsApi.getMe();
        const mappedPro = mapProfessionalFromApi(pro);
        setWorkers([mappedPro]);
        const enrichedUser = {
          ...mappedUser,
          professionalId: mappedPro.professionalId,
          applicationStatus: mappedPro.applicationStatus,
          accountStatus: mappedPro.accountStatus,
        };
        setUser(enrichedUser);
        const [assigned, available] = await Promise.all([
          bookingsApi.assigned().catch(() => []),
          pro.verificationStatus === 'APPROVED' && pro.accountStatus === 'ACTIVE'
            ? bookingsApi.available().catch(() => [])
            : Promise.resolve([]),
        ]);
        const merged = [...available, ...assigned].reduce((acc, item) => {
          if (!acc.some((x) => x.bookingId === item.bookingId)) acc.push(item);
          return acc;
        }, []);
        setBookings(merged.map((b) => mapBookingFromApi(b, activeCategories)));
        return enrichedUser;
      } else if (mappedUser.role === 'admin') {
        const [pros, allBookings, logs] = await Promise.all([
          adminApi.listProfessionals(),
          adminApi.listBookings(),
          adminApi.listAuditLogs(),
        ]);
        setWorkers(pros.map(mapProfessionalFromApi));
        setBookings(allBookings.map((b) => mapBookingFromApi(b, activeCategories)));
        setAuditLog(logs.map(mapAuditFromApi));
        return mappedUser;
      }
      return mappedUser;
    } catch (err) {
      if (err?.status === 401) {
        clearAuthToken();
        setUser(null);
      }
      return mappedUser;
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      let loadedCategories = INITIAL_CATEGORIES;
      try {
        const apiCats = await categoriesApi.list();
        if (Array.isArray(apiCats) && apiCats.length > 0) {
          loadedCategories = apiCats.map(mapCategoryFromApi);
          if (active) setCategories(loadedCategories);
        }
      } catch {
        // Fallback to static category metadata if backend is offline
      }

      const token = getAuthToken();
      if (token) {
        try {
          const me = await authApi.me();
          const mappedUser = mapUserFromApi(me);
          if (active) {
            setUser(mappedUser);
            await hydrateForUser(mappedUser, loadedCategories);
          }
        } catch {
          clearAuthToken();
          if (active) setUser(null);
        }
      }
      if (active) setAuthReady(true);
    })();
    return () => {
      active = false;
    };
  }, [hydrateForUser]);

  const signIn = useCallback(
    async ({ role, email, password }) => {
      try {
        const res = await authApi.login({ email: String(email || '').trim(), password });
        if (role && BACKEND_ROLE_TO_UI[res.user?.role] !== role) {
          pushToast('Account role notice', `Signed in as ${res.user?.role}.`, 'info');
        }
        setAuthToken(res.token);
        const mappedUser = mapUserFromApi(res.user);
        setUser(mappedUser);
        const hydratedUser = await hydrateForUser(mappedUser, categories);
        pushToast(`Signed in as ${mappedUser.name}`, 'Connected to Takumi backend.', 'success');
        return hydratedUser;
      } catch (err) {
        pushToast('Sign in failed', err?.message || 'Invalid email or password.', 'warning');
        throw err;
      }
    },
    [categories, hydrateForUser, pushToast]
  );

  const registerCustomer = useCallback(
    async ({ fullName, email, phone, password, defaultAddress, defaultArea, defaultPostalCode }) => {
      try {
        const res = await authApi.registerCustomer({
          fullName,
          email,
          phone,
          password,
          defaultAddress,
          defaultArea,
          defaultPostalCode,
        });
        setAuthToken(res.token);
        const mappedUser = mapUserFromApi(res.user);
        setUser(mappedUser);
        await hydrateForUser(mappedUser, categories);
        pushToast(`Welcome, ${mappedUser.name}`, 'Your Takumi customer account is ready.', 'success');
        return mappedUser;
      } catch (err) {
        pushToast('Registration failed', err?.message || 'Could not create account.', 'warning');
        throw err;
      }
    },
    [categories, hydrateForUser, pushToast]
  );

  const signOut = useCallback(() => {
    clearAuthToken();
    setUser(null);
    setBookings([]);
    setWorkers([]);
    setNotifications([]);
    setAuditLog([]);
    pushToast('Signed out', 'Your session has been cleared.', 'neutral');
  }, [pushToast]);

  const updateCustomerProfile = useCallback(
    async (patch) => {
      try {
        const updated = await authApi.updateMe({
          fullName: patch.name ?? patch.fullName,
          phone: patch.phone,
          defaultAddress: patch.defaultAddress,
          defaultArea: patch.defaultArea,
          defaultPostalCode: patch.defaultPin ?? patch.defaultPostalCode,
        });
        const mapped = mapUserFromApi(updated);
        setUser(mapped);
        pushToast('Profile saved', 'Your profile was updated in PostgreSQL.', 'success');
        return mapped;
      } catch (err) {
        pushToast('Update failed', err?.message || 'Could not update profile.', 'warning');
        throw err;
      }
    },
    [pushToast]
  );

  const createBooking = useCallback(
    async (draft) => {
      const cat = categories.find((c) => c.id === draft.categoryId || String(c.backendId) === String(draft.categoryId));
      const payload = {
        categoryId: cat?.backendId || Number(draft.categoryId),
        workType: draft.workType,
        description: draft.description?.trim() || '',
        serviceAddress: draft.address.trim(),
        landmark: draft.landmark?.trim() || '',
        area: draft.area,
        postalCode: draft.pinCode,
        scheduledDate: draft.date,
        timeSlot: draft.timeSlot,
        estimatedPrice: cat?.startingPrice ?? 299,
      };
      try {
        const created = await bookingsApi.create(payload);
        const mapped = mapBookingFromApi(created, categories);
        setBookings((prev) => [mapped, ...prev]);
        pushToast('Booking created', `Ticket ${mapped.ticketNumber} submitted.`, 'success');
        return mapped;
      } catch (err) {
        pushToast('Booking failed', err?.message || 'Please sign in as a customer to book.', 'warning');
        throw err;
      }
    },
    [categories, pushToast]
  );

  const acceptBooking = useCallback(
    async (bookingId) => {
      try {
        const updated = await bookingsApi.accept(bookingId);
        const mapped = mapBookingFromApi(updated, categories);
        setBookings((prev) => prev.map((b) => (b.id === String(bookingId) ? mapped : b)));
        pushToast('Booking accepted', `Ticket ${mapped.ticketNumber} assigned to you.`, 'success');
        return mapped;
      } catch (err) {
        pushToast('Could not accept booking', err?.message || 'Booking is no longer available.', 'warning');
        throw err;
      }
    },
    [categories, pushToast]
  );

  const rejectBooking = useCallback(
    async (bookingId) => {
      const workerId = user?.id || 'worker';
      setRejectedBookingIdsByWorker((prev) => {
        const existing = prev[workerId] || [];
        return {
          ...prev,
          [workerId]: existing.includes(bookingId) ? existing : [...existing, bookingId],
        };
      });
      pushToast('Request passed', 'Hidden from your queue.', 'neutral');
    },
    [user?.id, pushToast]
  );

  const advanceBookingStatus = useCallback(
    async (bookingId, nextStatus, noteText) => {
      try {
        const updated = await bookingsApi.updateStatus(bookingId, toApiStatus(nextStatus), noteText);
        const mapped = mapBookingFromApi(updated, categories);
        setBookings((prev) => prev.map((b) => (b.id === String(bookingId) ? mapped : b)));
        pushToast(`Status updated: ${mapped.status}`, 'Saved to database.', 'success');
        return mapped;
      } catch (err) {
        pushToast('Status update failed', err?.message || 'Not authorized.', 'warning');
        throw err;
      }
    },
    [categories, pushToast]
  );

  const verifyOtpAndStartWork = useCallback(
    async (bookingId, enteredOtp) => {
      try {
        const updated = await bookingsApi.verifyOtp(bookingId, String(enteredOtp || '').trim());
        const mapped = mapBookingFromApi(updated, categories);
        setBookings((prev) => prev.map((b) => (b.id === String(bookingId) ? mapped : b)));
        pushToast('OTP verified', 'Work is now in progress.', 'success');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err?.message || 'Invalid start OTP.' };
      }
    },
    [categories, pushToast]
  );

  const cancelBooking = useCallback(
    async (bookingId, reason = 'Cancelled by user') => advanceBookingStatus(bookingId, 'CANCELLED', reason),
    [advanceBookingStatus]
  );

  const submitReview = useCallback(
    async (bookingId, { rating, comment }) => {
      try {
        await bookingsApi.submitReview(bookingId, { rating: Number(rating), comment: comment?.trim() || '' });
        pushToast('Review submitted', 'Thank you for your feedback.', 'success');
      } catch (err) {
        pushToast('Review failed', err?.message || 'Could not submit review.', 'warning');
        throw err;
      }
    },
    [pushToast]
  );

  const submitWorkerApplication = useCallback(
    async (application, existingWorkerId = null) => {
      const mapDocs = (list, docType) =>
        (list || [])
          .filter((d) => d && d.url)
          .map((d) => ({
            documentType: docType,
            originalFilename: d.name || `${docType.toLowerCase()}.png`,
            documentUrl: d.url,
            mimeType: d.type || 'image/png',
            fileSizeBytes: d.size || 1024,
          }));

      try {
        if (existingWorkerId) {
          const resubmitDocs = [
            ...mapDocs(application.idDocuments || (application.idDocument ? [application.idDocument] : []), 'GOV_ID'),
            ...mapDocs(application.certificates, 'CERTIFICATE'),
            ...mapDocs(application.workPhotos, 'WORK_PHOTO'),
          ];
          const updated = await professionalsApi.resubmit({
            experienceYears: Number(application.experienceYears) || 0,
            bio: application.bio,
            area: application.area,
            postalCode: application.pinCode,
            documents: resubmitDocs,
          });
          const mapped = mapProfessionalFromApi(updated);
          setWorkers((prev) => prev.map((w) => (w.id === mapped.id ? mapped : w)));
          pushToast('Application resubmitted', 'Sent for admin verification.', 'success');
          return mapped.id;
        }

        const cat = categories.find((c) => c.id === application.trade || String(c.backendId) === String(application.trade));
        const docs = [
          ...mapDocs(application.idDocuments || (application.idDocument ? [application.idDocument] : []), 'GOV_ID'),
          ...mapDocs(application.certificates, 'CERTIFICATE'),
          ...mapDocs(application.workPhotos, 'WORK_PHOTO'),
        ];
        if (docs.length === 0) {
          throw new Error('Please upload at least one valid verification document.');
        }

        const res = await professionalsApi.register({
          fullName: application.name,
          email: application.email,
          phone: application.phone,
          password: application.password,
          categoryId: cat?.backendId || 1,
          experienceYears: Number(application.experienceYears) || 0,
          basePrice: cat?.startingPrice ?? 299,
          city: application.city || 'Bengaluru',
          state: application.state || 'Karnataka',
          area: application.area,
          postalCode: application.pinCode,
          serviceRadiusKm: 10,
          bio: application.bio,
          documents: docs,
        });
        setAuthToken(res.token);
        const mappedUser = mapUserFromApi(res.user);
        setUser(mappedUser);
        const hydrated = await hydrateForUser(mappedUser, categories);
        pushToast('Application submitted', 'Your profile is pending admin verification.', 'success');
        return hydrated?.professionalId ? String(hydrated.professionalId) : mappedUser.id;
      } catch (err) {
        pushToast('Submission failed', err?.message || 'Could not submit application.', 'warning');
        throw err;
      }
    },
    [categories, hydrateForUser, pushToast]
  );

  const updateWorkerProfile = useCallback(
    async (_workerId, patch) => {
      try {
        const updated = await professionalsApi.updateMe({
          fullName: patch.name,
          phone: patch.phone,
          experienceYears: patch.experienceYears,
          bio: patch.bio,
          profilePhotoUrl: patch.profilePhotoUrl,
          area: patch.area,
          postalCode: patch.pinCode,
        });
        const mapped = mapProfessionalFromApi(updated);
        setWorkers((prev) => prev.map((w) => (w.id === mapped.id ? mapped : w)));
        pushToast('Worker profile saved', 'Changes saved to PostgreSQL.', 'success');
        return mapped;
      } catch (err) {
        pushToast('Update failed', err?.message || 'Could not save worker profile.', 'warning');
        throw err;
      }
    },
    [pushToast]
  );

  const updateWorkerVerification = useCallback(
    async (workerId, decision, note = '') => {
      try {
        const updated = await adminApi.verifyProfessional(workerId, decision, note);
        const mapped = mapProfessionalFromApi(updated);
        setWorkers((prev) => prev.map((w) => (w.id === mapped.id ? mapped : w)));
        pushToast(`Verification updated (${decision.toLowerCase()})`, 'Saved to PostgreSQL.', 'success');
      } catch (err) {
        pushToast('Verification failed', err?.message || 'Admin permission required.', 'warning');
        throw err;
      }
    },
    [pushToast]
  );

  const updateCategory = useCallback(
    async (categoryId, patch) => {
      const cat = categories.find((c) => c.id === categoryId || String(c.backendId) === String(categoryId));
      try {
        const updated = await adminApi.updateCategory(cat?.backendId || categoryId, {
          categoryName: patch.name,
          startingPrice: patch.startingPrice,
          description: patch.description,
          isActive: patch.active,
        });
        const mapped = mapCategoryFromApi(updated);
        setCategories((prev) => prev.map((c) => (c.backendId === mapped.backendId ? mapped : c)));
        pushToast('Category updated', 'Changes saved to PostgreSQL.', 'success');
      } catch (err) {
        pushToast('Category update failed', err?.message || 'Admin permission required.', 'warning');
        throw err;
      }
    },
    [categories, pushToast]
  );

  const addCategory = useCallback(
    async (category) => {
      try {
        const created = await adminApi.createCategory({
          categoryName: category.name.trim(),
          icon: category.icon || 'wrench',
          startingPrice: Number(category.startingPrice) || 299,
          description: category.description?.trim() || '',
        });
        const mapped = mapCategoryFromApi(created);
        setCategories((prev) => [...prev, mapped]);
        pushToast('Service category added', 'Saved to PostgreSQL.', 'success');
      } catch (err) {
        pushToast('Create category failed', err?.message || 'Admin permission required.', 'warning');
        throw err;
      }
    },
    [pushToast]
  );

  const markNotificationRead = useCallback(async (id) => {
    try {
      await notificationsApi.markRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === String(id) ? { ...n, read: true } : n)));
    } catch {
      // Ignore transient read error
    }
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    try {
      await notificationsApi.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {
      // Ignore transient read error
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      authReady,
      categories,
      workers,
      bookings,
      notifications,
      auditLog,
      rejectedBookingIdsByWorker,
      areas: SERVICE_AREAS,
      toasts,
      dismissToast,
      pushToast,
      signIn,
      registerCustomer,
      signOut,
      updateCustomerProfile,
      updateWorkerProfile,
      refreshWorkerProfile,
      createBooking,
      acceptBooking,
      rejectBooking,
      advanceBookingStatus,
      verifyOtpAndStartWork,
      cancelBooking,
      submitReview,
      submitWorkerApplication,
      updateWorkerVerification,
      updateCategory,
      addCategory,
      markNotificationRead,
      markAllNotificationsRead,
    }),
    [
      user,
      authReady,
      categories,
      workers,
      bookings,
      notifications,
      auditLog,
      rejectedBookingIdsByWorker,
      toasts,
      dismissToast,
      pushToast,
      signIn,
      registerCustomer,
      signOut,
      updateCustomerProfile,
      updateWorkerProfile,
      refreshWorkerProfile,
      createBooking,
      acceptBooking,
      rejectBooking,
      advanceBookingStatus,
      verifyOtpAndStartWork,
      cancelBooking,
      submitReview,
      submitWorkerApplication,
      updateWorkerVerification,
      updateCategory,
      addCategory,
      markNotificationRead,
      markAllNotificationsRead,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
