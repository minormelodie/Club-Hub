// server/src/services/reminderService.js
// Finds tasks that are due soon and announces each one on the event bus.
// It never sends email itself: that is the observers' job (Observer pattern).
function createReminderService(reminderRepo, eventBus, { windowHours = 24 } = {}) {
  // Stops two runs from overlapping and double-sending (for example, the
  // timer firing while a manual trigger is still working).
  let running = false;

  return {
    async sendDueSoonReminders() {
      if (running) return { skipped: true, checked: 0, sent: 0, failed: 0 };
      running = true;

      try {
        const tasks = await reminderRepo.listDueSoon(windowHours);
        let sent = 0;
        let failed = 0;

        for (const task of tasks) {
          const result = await eventBus.publish('task.dueSoon', {
            taskId: task.id,
            taskTitle: task.title,
            dueDate: task.due_date,
            assignee: { id: task.user_id, name: task.user_name, email: task.user_email },
            eventTitle: task.event_title,
            clubId: task.club_id,
            clubName: task.club_name,
          });

          // Only mark the task as reminded if somebody was notified and
          // nothing failed. Otherwise the next run tries again.
          if (result.delivered > 0 && result.failed === 0) {
            await reminderRepo.markReminderSent(task.id);
            sent += 1;
          } else {
            failed += 1;
          }
        }

        return { skipped: false, checked: tasks.length, sent, failed };
      } finally {
        running = false;
      }
    },
  };
}

module.exports = { createReminderService };