// server/src/services/userService.js
// Business rules for a user's own settings.
const { AppError } = require('../errors');

function createUserService(userRepo) {
  return {
    async getSettings(userId) {
      const settings = await userRepo.findSettings(userId);
      if (!settings) throw new AppError('User not found', 404);
      return { remindersEnabled: settings.reminders_enabled };
    },

    async updateSettings({ userId, remindersEnabled }) {
      if (typeof remindersEnabled !== 'boolean') {
        throw new AppError('remindersEnabled must be true or false', 400);
      }
      const settings = await userRepo.setRemindersEnabled(userId, remindersEnabled);
      if (!settings) throw new AppError('User not found', 404);
      return { remindersEnabled: settings.reminders_enabled };
    },
  };
}

module.exports = { createUserService };