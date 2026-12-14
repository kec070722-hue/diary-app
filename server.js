require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3385;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

let isConnected = false;
async function connectDB() {
  if (isConnected) return;
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI 환경변수가 설정되지 않았습니다.');
  }
  await mongoose.connect(process.env.MONGODB_URI);
  isConnected = true;
}

const diarySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    content: { type: String, required: true, trim: true },
    mood: { type: String, default: '😊' }
  },
  { timestamps: true }
);

const Diary = mongoose.models.Diary || mongoose.model('Diary', diarySchema);

app.get('/api/diaries', async (req, res) => {
  try {
    await connectDB();
    const diaries = await Diary.find().sort({ createdAt: -1 });
    res.json(diaries);
  } catch (err) {
    res.status(500).json({ message: '일기 목록 조회 실패', error: err.message });
  }
});

app.post('/api/diaries', async (req, res) => {
  try {
    await connectDB();
    const { title, content, mood } = req.body;
    if (!title || !content) {
      return res.status(400).json({ message: '제목과 내용을 입력해주세요.' });
    }
    const created = await Diary.create({ title, content, mood: mood || '😊' });
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ message: '일기 저장 실패', error: err.message });
  }
});

app.put('/api/diaries/:id', async (req, res) => {
  try {
    await connectDB();
    const { title, content, mood } = req.body;
    const updated = await Diary.findByIdAndUpdate(
      req.params.id,
      { title, content, mood },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return res.status(404).json({ message: '해당 일기를 찾을 수 없습니다.' });
    }
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: '일기 수정 실패', error: err.message });
  }
});

app.delete('/api/diaries/:id', async (req, res) => {
  try {
    await connectDB();
    const deleted = await Diary.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: '해당 일기를 찾을 수 없습니다.' });
    }
    res.json({ message: '삭제 완료' });
  } catch (err) {
    res.status(500).json({ message: '일기 삭제 실패', error: err.message });
  }
});

app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`서버 실행 중: http://localhost:${PORT}`);
  });
}

module.exports = app;
