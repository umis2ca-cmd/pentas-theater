import type { Work } from '../types/theater';

export interface GeneratedSpoilerFreeIntro {
  catchphrase: string;
  lines: string;
  usedGemini: boolean;
}

function buildLocalSpoilerFreeIntro(work: Work): GeneratedSpoilerFreeIntro {
  const genresText = work.genres.length > 0 ? work.genres.slice(0, 2).join('×') : '話題作';
  const moodList = work.moodTags.slice(0, 3).map((t) => `「${t}」`).join('・');
  const firstSentence = work.officialSynopsis
    ? work.officialSynopsis.split(/[。！？]/).filter(Boolean)[0]?.trim()
    : '';

  const catchphrase =
    work.catchphrase ||
    (moodList
      ? `${moodList}の余韻が胸に残る、忘れられない${genresText}。`
      : `見終えたあと、きっと誰かに語りたくなる珠玉の${genresText}。`);

  const line1 = firstSentence
    ? `${firstSentence}。そんな導入から静かに物語へと引き込まれていきます。`
    : `『${work.title}』は、独特の世界観と丁寧な人物描写で一気に心を掴まれる一作です。`;

  const line2 = moodList
    ? `${moodList}といった空気が作品全体を包み込み、映像と音楽の重なりが贅沢な時間を演出してくれます。`
    : `${genresText}ならではの心地よい緊張感と感情の揺れ動きが、細部まで丁寧に描かれています。`;

  const line3 =
    work.favoriteRating >= 4
      ? 'ネタバレなしで飛び込んでこそ味わえる感動があるので、週末のご褒美シアターに心からおすすめです。'
      : '少し日常を離れて物語に浸りたい夜に、そっと寄り添ってくれる作品です。';

  return {
    catchphrase,
    lines: `${line1}\n${line2}\n${line3}`,
    usedGemini: false,
  };
}

export async function generateSpoilerFreeIntro(
  work: Work,
  geminiApiKey: string
): Promise<GeneratedSpoilerFreeIntro> {
  const trimmedKey = geminiApiKey.trim();
  if (!trimmedKey) {
    return buildLocalSpoilerFreeIntro(work);
  }

  const prompt = `あなたは映画・ドラマ・アニメ・舞台のキュレーターです。
以下の作品情報をもとに、未視聴の人が「観てみたい！」と思うような【完全ネタバレなし】の紹介文を作成してください。
厳守事項：
- 結末や重要な展開のネタバレは絶対に含めないこと。
- 以下のJSON形式のみを返すこと（マークダウンのコードブロックなし）。
{"catchphrase":"25〜40文字程度の魅力的なキャッチコピー","lines":"1行目\\n2行目\\n3行目（改行区切りでちょうど3行の紹介文）"}

作品タイトル: ${work.title}
ジャンル: ${work.genres.join(', ')}
ムードタグ: ${work.moodTags.join(', ')}
公式あらすじ: ${work.officialSynopsis}
鑑賞者のメモ（ネタバレ要素は除去して雰囲気だけ参考にすること）: ${work.spoilerReview}`;

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(trimmedKey)}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!res.ok) {
      throw new Error(`Gemini APIエラー (${res.status})`);
    }
    const data = await res.json();
    const rawText: string = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
    const parsed = JSON.parse(cleaned) as { catchphrase?: string; lines?: string };

    if (!parsed.catchphrase || !parsed.lines) {
      return buildLocalSpoilerFreeIntro(work);
    }
    return {
      catchphrase: parsed.catchphrase.trim(),
      lines: parsed.lines.trim(),
      usedGemini: true,
    };
  } catch (err) {
    console.warn('Gemini generation failed, falling back to local template:', err);
    return buildLocalSpoilerFreeIntro(work);
  }
}
