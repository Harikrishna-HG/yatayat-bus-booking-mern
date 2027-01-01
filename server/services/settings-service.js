const PlatformSettings = require('../models/platform-settings-model');

const getSettings = async () =>
  (await PlatformSettings.findById('platform')) ?? new PlatformSettings({ _id: 'platform' });

const updateSettings = (changes) =>
  PlatformSettings.findByIdAndUpdate('platform', changes, {
    upsert: true,
    returnDocument: 'after',
    setDefaultsOnInsert: true,
    runValidators: true,
  });

module.exports = { getSettings, updateSettings };
