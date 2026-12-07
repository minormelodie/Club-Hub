// server/src/app.js
// Wires the layers together: repository -> service -> routes.
// Also sets up the Observer pattern: the reminder service publishes events
// on the event bus, and the observers registered here react to them.
const express = require('express');
const cors = require('cors');
const userRepository = require('./repositories/userRepository');
const clubRepository = require('./repositories/clubRepository');
const membershipRepository = require('./repositories/membershipRepository');
const eventRepository = require('./repositories/eventRepository');
const taskRepository = require('./repositories/taskRepository');
const attachmentRepository = require('./repositories/attachmentRepository');
const commentRepository = require('./repositories/commentRepository');
const searchRepository = require('./repositories/searchRepository');
const reminderRepository = require('./repositories/reminderRepository');
const { createAuthService } = require('./services/authService');
const { createUserService } = require('./services/userService');
const { createClubService } = require('./services/clubService');
const { createMembershipService } = require('./services/membershipService');
const { createEventService } = require('./services/eventService');
const { createTaskService } = require('./services/taskService');
const { createAttachmentService } = require('./services/attachmentService');
const { createCommentService } = require('./services/commentService');
const { createSearchService } = require('./services/searchService');
const { createReminderService } = require('./services/reminderService');
const { createEventBus } = require('./events/eventBus');
const { createMailer } = require('./notifications/mailer');
const { createReminderEmailObserver } = require('./notifications/reminderEmail');
const { logReminderObserver } = require('./notifications/logObserver');
const { createAuthRouter } = require('./routes/authRoutes');
const { createUserRouter } = require('./routes/userRoutes');
const { createClubRouter } = require('./routes/clubRoutes');
const { createMembershipRouter } = require('./routes/membershipRoutes');
const { createEventRouter } = require('./routes/eventRoutes');
const { createTaskRouter } = require('./routes/taskRoutes');
const { createMyTaskRouter } = require('./routes/myTaskRoutes');
const { createAttachmentRouter } = require('./routes/attachmentRoutes');
const { createCommentRouter } = require('./routes/commentRoutes');
const { createSearchRouter } = require('./routes/searchRoutes');
const { createInternalRouter } = require('./routes/internalRoutes');

const authService = createAuthService(userRepository, process.env.JWT_SECRET);
const userService = createUserService(userRepository);
const clubService = createClubService(clubRepository);
const membershipService = createMembershipService(membershipRepository);
const eventService = createEventService(eventRepository, membershipRepository);
const taskService = createTaskService(taskRepository, eventRepository, membershipRepository);
const attachmentService = createAttachmentService(attachmentRepository, eventRepository, membershipRepository);
const commentService = createCommentService(
  commentRepository,
  eventRepository,
  taskRepository,
  membershipRepository
);
const searchService = createSearchService(searchRepository);

// Observer pattern: both observers react to every "task.dueSoon" event.
const eventBus = createEventBus();
eventBus.subscribe('task.dueSoon', createReminderEmailObserver(createMailer()));
eventBus.subscribe('task.dueSoon', logReminderObserver);
const reminderService = createReminderService(reminderRepository, eventBus);

const app = express();
app.locals.reminderService = reminderService; // index.js starts the timer with this
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', createAuthRouter(authService));
app.use('/api/users', createUserRouter(userService));
app.use('/api/clubs', createClubRouter(clubService));
app.use('/api/clubs', createMembershipRouter(membershipService));
app.use('/api/clubs', createEventRouter(eventService));
app.use('/api/clubs', createTaskRouter(taskService));
app.use('/api/clubs', createAttachmentRouter(attachmentService));
app.use('/api/clubs', createCommentRouter(commentService));
app.use('/api/tasks', createMyTaskRouter(taskService));
app.use('/api/search', createSearchRouter(searchService));
app.use('/api/internal', createInternalRouter(reminderService, process.env.CRON_SECRET));

// Turns thrown errors into JSON responses.
app.use((err, req, res, next) => {
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Something went wrong' });
});

module.exports = app;