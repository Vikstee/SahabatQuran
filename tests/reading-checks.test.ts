import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freshData, validData } from '../src/lib/data';
import {
  beginCycle,
  beginDraft,
  activeCycle,
  coverage,
} from '../src/features/journey/khatam/progress';
import {
  markRead,
  resetReading,
  resumeReading,
} from '../src/features/journey/khatam/reading-checks';
import {
  voiceMatches,
  arabicWords,
  matchVoiceReading,
} from '../src/features/journey/khatam/voice-matching';

test('manual and voice checks persist in a single session, preserve gaps, and can be undone or reset', () => {
  let data = beginDraft(beginCycle(freshData(), null, 'cycle'), 'reading');
  data = markRead(data, 1, true, 'reading', 'manual');
  data = markRead(data, 3, true, 'reading', 'voice');
  assert.deepEqual([...coverage(activeCycle(data))], [1, 3]);
  assert.equal(activeCycle(data)!.sessions.length, 1);
  data = markRead(data, 3, true, 'reading', 'voice');
  assert.equal(coverage(activeCycle(data)).size, 2);
  data.khatam!.draft!.parts['3'] = [0];
  data = markRead(data, 3, false, 'reading', 'manual');
  assert.equal(data.khatam!.draft!.parts['3'], undefined);
  assert.deepEqual([...coverage(activeCycle(data))], [1]);
  assert.equal(validData(data), true);
  data = resetReading(data);
  assert.equal(coverage(activeCycle(data)).size, 0);
  assert.equal(data.khatam!.draft, null);
  assert.equal(validData(data), true);
});
test('medium Arabic matching tolerates diacritics, letter variants and small recognition typos', () => {
  assert.deepEqual(arabicWords('ٱلْحَمْدُ لِلَّهِ'), ['الحمد', 'لله']);
  assert.equal(
    voiceMatches('بسم الله الرحمان الرحيم', 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ'),
    true,
  );
  assert.equal(voiceMatches('الحمد لله رب العلمين', 'الحمد لله رب العالمين'), true);
  assert.equal(voiceMatches('اهدنا الصراط المستقيم', 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ'), true);
  assert.equal(voiceMatches('مالك يوم الدين', 'مٰلِكِ يَوْمِ الدِّيْنِۗ'), true);
  assert.equal(
    voiceMatches('الحمد لله رب العالمين', 'اَلْحَمْدُ لِلّٰهِ رَبِّ الْعٰلَمِيْنَۙ'),
    true,
  );
  assert.equal(voiceMatches('رحلة جميلة في المدينة', 'الحمد لله رب العالمين'), false);
  assert.equal(voiceMatches('الله', 'بسم الله الرحمن الرحيم'), false);
  assert.equal(voiceMatches('hello world', 'الحمد لله'), false);
});

test('resume advances checked verses across surahs, preserves unread history and returns to gaps at Quran end', () => {
  let data = beginCycle(freshData(), null, 'resume');
  data.lastRead = { surah: 1, ayah: 7, name: 'Al-Fatihah' };
  assert.equal(resumeReading(data)?.ayah, 7);
  data = markRead(data, 7, true, 'session', 'manual');
  assert.deepEqual(resumeReading(data), { surah: 2, ayah: 1, name: 'Al-Baqarah' });
  data = markRead(data, 8, true, 'session', 'voice');
  assert.equal(resumeReading(data)?.ayah, 2);
  data = markRead(data, 6236, true, 'session', 'manual');
  assert.deepEqual(resumeReading(data), { surah: 1, ayah: 1, name: 'Al-Fatihah' });
  data.khatam!.cycles[0].sessions[0].verses = Array.from({ length: 6236 }, (_, i) => i + 1);
  data.khatam!.cycles[0].completedAt = new Date().toISOString();
  assert.equal(resumeReading(data), null);
  const ordinary = freshData();
  ordinary.lastRead = { surah: 1, ayah: 7, name: 'Al-Fatihah' };
  assert.deepEqual(resumeReading(ordinary), ordinary.lastRead);
});

test('voice keeps the opening and ending while rejecting incomplete or unrelated readings', () => {
  assert.equal(voiceMatches('اهدنا الصرات', 'اهدنا الصراط المستقيم'), false);
  assert.equal(
    voiceMatches(
      'صراط الذين انعمت المغضوب الضالين',
      'صراط الذين أنعمت عليهم غير المغضوب عليهم ولا الضالين',
    ),
    false,
  );
  assert.equal(voiceMatches('بسم الله', 'بسم الله الرحمن الرحيم'), false);
  assert.equal(voiceMatches('رحلة جميلة في المدينة', 'إياك نعبد وإياك نستعين'), false);
  assert.equal(voiceMatches('بسم الرحمن الرحيم', 'بسم الله الرحمن الرحيم'), false);
  assert.equal(voiceMatches('بسم الله الرحيم الرحمن', 'بسم الله الرحمن الرحيم'), false);
  assert.equal(voiceMatches('الحمد لله رب', 'الحمد لله رب العالمين'), false);
  assert.equal(voiceMatches('اياك نعبد واياك', 'إياك نعبد وإياك نستعين'), false);
  assert.equal(voiceMatches('ملك نوم الدين', 'مَالِكِ يَوْمِ الدِّينِ'), false);
  assert.equal(voiceMatches('اهدنا الصراط المستق', 'اهدنا الصراط المستقيم'), false);
  assert.equal(voiceMatches('الحمد لله رب العالمين', 'الحمد لله رب العالمين'), true);
  assert.equal(voiceMatches('بسم الله الرحمن الرحيم', 'بسم الله الرحمن الرحيم'), true);
  assert.equal(voiceMatches('بسم الله غيره الرحيم', 'بسم الله الرحمن الرحيم'), false);
});

test('fast-reading matching accepts merged or split words and bounded ASR errors', () => {
  assert.equal(
    voiceMatches('بسمالله الرحمنالرحيم', 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ'),
    true,
  );
  assert.equal(
    voiceMatches('الحمدلله ربالعالمين', 'اَلْحَمْدُ لِلّٰهِ رَبِّ الْعٰلَمِيْنَۙ'),
    true,
  );
  assert.equal(voiceMatches('اياك نعبد و اياك نستعين', 'إياك نعبد وإياك نستعين'), true);
  assert.equal(voiceMatches('اهدنا الصرات المستقيم', 'اهدنا الصراط المستقيم'), true);
  assert.equal(voiceMatches('الحمد لله العالمين', 'الحمد لله رب العالمين'), true);
  assert.equal(voiceMatches('الحمدلله رب', 'الحمد لله رب العالمين'), false);
  assert.equal(voiceMatches('بسمالله الرحمن', 'بسم الله الرحمن الرحيم'), false);
  assert.equal(voiceMatches('الرحيم الرحمن الله بسم', 'بسم الله الرحمن الرحيم'), false);
});

test('a completed ayah consumes its words before the following ayah is checked', () => {
  const rest = matchVoiceReading(
    'بسم الله الرحمن الرحيم الحمد لله رب العالمين',
    'بسم الله الرحمن الرحيم',
  );
  assert.equal(rest, 'الحمد لله رب العالمين');
  assert.equal(matchVoiceReading(rest!, 'الرحمن الرحيم'), null);
  assert.equal(matchVoiceReading(rest!, 'الحمد لله رب العالمين'), '');
  assert.equal(matchVoiceReading('بسمالله الرحمنالرحيم', 'بسم الله الرحمن الرحيم'), '');
  assert.equal(
    voiceMatches(
      `بسم الله الرحمن الرحيم ${Array(250).fill('كلمة').join(' ')}`,
      'بسم الله الرحمن الرحيم',
    ),
    true,
  );
});

test('Latin pronunciation references recognize Quran opening letters in named and compact Arabic speech', () => {
  const opening = 'الۤمّۤ ۚ';
  const latin = 'Alif lām mīm.';
  for (const spoken of ['الف لام ميم', 'ألف لام ميم', 'الم', 'الفلامميم', 'Alif Lam Mim'])
    assert.equal(voiceMatches(spoken, opening, latin), true, spoken);
  assert.equal(matchVoiceReading('الف لام ميم ذلك الكتاب', opening, latin, true), 'ذلك الكتاب');
  assert.equal(matchVoiceReading('الف لام', opening, latin, true), null);
  assert.equal(matchVoiceReading('الف ميم لام', opening, latin, true), null);
  assert.equal(matchVoiceReading('العالمين', opening, latin, true), null);
  assert.equal(voiceMatches('كاف ها يا عين صاد', 'كۤهٰيٰعۤصۤ', 'Kāf hā yā ‘aīn ṣād.'), true);
  assert.equal(voiceMatches('حا ميم', 'حٰمۤ', 'Ḥā mīm.'), true);
  assert.equal(voiceMatches('حاء ميم', 'حٰمۤ', 'Ḥā mīm.'), true);
  assert.equal(
    voiceMatches(
      'الف لام را تلك ايات الكتاب الحكيم',
      'الۤرٰ ۗتِلْكَ اٰيٰتُ الْكِتٰبِ الْحَكِيْمِ',
      'Alif lām rā, tilka āyātul-kitābil-ḥakīm(i).',
    ),
    true,
  );
  assert.equal(
    voiceMatches(
      'الم نشرح لك صدرك',
      'اَلَمْ نَشْرَحْ لَكَ صَدْرَكَ',
      'Alam nasyraḥ laka ṣadrak(a).',
    ),
    true,
  );
});

test('interim speech requires a complete ending, while a single-word ayah can precede continuing speech', () => {
  assert.equal(matchVoiceReading('الحمد لله رب العالمين', 'الحمد لله رب العالمين', '', true), '');
  assert.equal(matchVoiceReading('الحمد لله رب العالمي', 'الحمد لله رب العالمين', '', true), null);
  assert.equal(matchVoiceReading('الحمد لله رب', 'الحمد لله رب العالمين', '', true), null);
  assert.equal(matchVoiceReading('مدهامتان فيهما عينان', 'مدهامتان'), 'فيهما عينان');
  assert.equal(
    matchVoiceReading(
      'Bismillahir rahmanir rahim',
      'بسم الله الرحمن الرحيم',
      'Bismillāhir-raḥmānir-raḥīm(i).',
      true,
    ),
    '',
  );
});
