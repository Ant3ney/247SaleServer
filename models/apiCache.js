var mongoose = require('mongoose');

var apiCacheSchema = new mongoose.Schema({
   key: {
      type: String,
      required: true,
      unique: true,
      index: true,
   },
   data: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
   },
   fetchedAt: {
      type: Date,
      default: Date.now,
      index: true,
   },
});

module.exports = mongoose.model('ApiCache', apiCacheSchema);
