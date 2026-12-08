const { Schema, model } = require('mongoose');
const schema = new Schema({
 userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
 courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
 lessonId: { type: Schema.Types.ObjectId, ref: 'Lesson', required: true },
 completed: { type: Boolean, default: false },
 completedAt: { type: Date, default: null }
}, { timestamps: true });
schema.index({ userId: 1, lessonId: 1 }, { unique: true });
module.exports = model('LessonProgress', schema);
