(() => {
  const STORAGE_KEY = "eiken_pre2_wrong_ids_v1";

  const state = {
    allQuestions: [],
    wrongIds: new Set(),
    mode: "all", // "all" | "review"
    queue: [],
    currentIndex: 0,
    answered: false,
  };

  // DOM要素
  const el = {
    progressBadge: document.getElementById("progress-badge"),
    btnModeAll: document.getElementById("btn-mode-all"),
    btnModeReview: document.getElementById("btn-mode-review"),
    allCount: document.getElementById("all-count"),
    wrongCount: document.getElementById("wrong-count"),
    statusView: document.getElementById("status-view"),
    statusTitle: document.getElementById("status-title"),
    statusMessage: document.getElementById("status-message"),
    btnStatusAction: document.getElementById("btn-status-action"),
    quizView: document.getElementById("quiz-view"),
    questionEn: document.getElementById("question-en"),
    passageEn: document.getElementById("passage-en"),
    choicesList: document.getElementById("choices-list"),
    feedbackSection: document.getElementById("feedback-section"),
    resultBanner: document.getElementById("result-banner"),
    resultIcon: document.getElementById("result-icon"),
    resultText: document.getElementById("result-text"),
    reviewNotice: document.getElementById("review-notice"),
    paraphraseText: document.getElementById("paraphrase-text"),
    questionJa: document.getElementById("question-ja"),
    passageJa: document.getElementById("passage-ja"),
    btnToggleReview: document.getElementById("btn-toggle-review"),
    btnNext: document.getElementById("btn-next"),
  };

  // localStorage 読み書き
  function loadWrongIds() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return new Set();
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? new Set(parsed) : new Set();
    } catch {
      return new Set();
    }
  }

  function saveWrongIds() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...state.wrongIds]));
    } catch {
      // プライベートブラウズ等で保存不可の場合は無視
    }
  }

  // 安全に <mark> タグのみ許可して段落HTMLを生成
  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function renderPassageHtml(text, allowMark) {
    const paragraphs = String(text).split(/\n\s*\n/);
    return paragraphs
      .map((para) => {
        let escaped = escapeHtml(para.trim());
        if (allowMark) {
          escaped = escaped
            .replace(/&lt;mark&gt;/g, "<mark>")
            .replace(/&lt;\/mark&gt;/g, "</mark>");
        }
        return `<p>${escaped.replace(/\n/g, "<br>")}</p>`;
      })
      .join("");
  }

  // 上部タブとカウント表示を更新
  function updateHeader() {
    el.allCount.textContent = String(state.allQuestions.length);
    el.wrongCount.textContent = String(state.wrongIds.size);

    el.btnModeAll.classList.toggle("active", state.mode === "all");
    el.btnModeReview.classList.toggle("active", state.mode === "review");

    if (state.queue.length === 0 || state.currentIndex >= state.queue.length) {
      el.progressBadge.textContent =
        state.queue.length === 0
          ? "0 / 0"
          : `${state.queue.length} / ${state.queue.length}`;
    } else {
      el.progressBadge.textContent = `${state.currentIndex + 1} / ${state.queue.length}`;
    }
  }

  function showStatus(title, message, actionLabel, onAction) {
    el.quizView.classList.add("hidden");
    el.statusView.classList.remove("hidden");
    el.statusTitle.textContent = title;
    el.statusMessage.textContent = message;

    if (actionLabel && onAction) {
      el.btnStatusAction.textContent = actionLabel;
      el.btnStatusAction.classList.remove("hidden");
      el.btnStatusAction.onclick = onAction;
    } else {
      el.btnStatusAction.classList.add("hidden");
      el.btnStatusAction.onclick = null;
    }
    updateHeader();
  }

  // モード開始
  function startMode(mode) {
    state.mode = mode;
    state.currentIndex = 0;
    state.answered = false;

    if (mode === "review") {
      state.queue = state.allQuestions.filter((q) => state.wrongIds.has(q.id));
    } else {
      state.queue = [...state.allQuestions];
    }

    if (state.queue.length === 0) {
      if (mode === "review") {
        showStatus(
          "復習する問題はありません",
          "間違えた問題が自動的にここへ追加されます。",
          "通常モードで解く",
          () => startMode("all")
        );
      } else {
        showStatus(
          "問題データがありません",
          "questions.json に問題を追加してください。",
          null,
          null
        );
      }
      return;
    }

    renderCurrentQuestion();
  }

  // 現在の問題を描画
  function renderCurrentQuestion() {
    if (state.currentIndex >= state.queue.length) {
      const isReview = state.mode === "review";
      const remainingWrong = state.wrongIds.size;
      const msg = isReview
        ? remainingWrong === 0
          ? "復習リストの問題をすべてクリアしました！"
          : `復習モードを一周しました（残り未復習: ${remainingWrong}問）。`
        : remainingWrong > 0
          ? `全問終了しました。間違えた問題が ${remainingWrong}問 あります。`
          : "全問終了しました！間違いはありません。";

      const actionLabel =
        remainingWrong > 0 ? "復習モードを始める" : "もう一度最初から解く";
      const actionFn =
        remainingWrong > 0 ? () => startMode("review") : () => startMode("all");

      showStatus("お疲れさまでした！", msg, actionLabel, actionFn);
      return;
    }

    const q = state.queue[state.currentIndex];
    state.answered = false;

    el.statusView.classList.add("hidden");
    el.quizView.classList.remove("hidden", "answered");
    el.feedbackSection.classList.add("hidden");

    el.questionEn.textContent = q.question;
    el.questionJa.textContent = "";
    el.passageEn.innerHTML = renderPassageHtml(q.passage, true);
    el.passageJa.innerHTML = "";

    el.choicesList.innerHTML = "";
    q.choices.forEach((choice, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice-btn";
      btn.dataset.index = String(idx);

      const numSpan = document.createElement("span");
      numSpan.className = "choice-num";
      numSpan.textContent = String(idx + 1);

      const bodySpan = document.createElement("span");
      bodySpan.className = "choice-body";

      const enSpan = document.createElement("span");
      enSpan.className = "choice-en";
      enSpan.textContent = choice.en;

      const jaSpan = document.createElement("span");
      jaSpan.className = "choice-ja";
      jaSpan.textContent = choice.ja;

      bodySpan.appendChild(enSpan);
      bodySpan.appendChild(jaSpan);
      btn.appendChild(numSpan);
      btn.appendChild(bodySpan);

      btn.addEventListener("click", () => handleAnswer(idx));
      el.choicesList.appendChild(btn);
    });

    updateHeader();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function updateReviewToggleButton(questionId) {
    const inReview = state.wrongIds.has(questionId);
    el.btnToggleReview.textContent = inReview
      ? "復習リストから外す"
      : "復習リストに追加する";
  }

  // 選択肢タップ時の処理
  function handleAnswer(selectedIndex) {
    if (state.answered) return;
    state.answered = true;

    const q = state.queue[state.currentIndex];
    const isCorrect = selectedIndex === q.answer_index;

    // 根拠ハイライトと選択肢の日本語訳を有効化
    el.quizView.classList.add("answered");

    // 選択肢ボタンの見た目更新
    const buttons = el.choicesList.querySelectorAll(".choice-btn");
    buttons.forEach((btn, idx) => {
      btn.disabled = true;
      if (idx === q.answer_index) {
        btn.classList.add("is-correct");
      } else if (idx === selectedIndex) {
        btn.classList.add("is-wrong");
      } else {
        btn.classList.add("is-dimmed");
      }
    });

    // 復習リスト（localStorage）の自動更新
    let reviewMessage = "";
    if (!isCorrect) {
      state.wrongIds.add(q.id);
      saveWrongIds();
      reviewMessage = "復習リストに自動保存しました。";
    } else if (state.mode === "review" && state.wrongIds.has(q.id)) {
      state.wrongIds.delete(q.id);
      saveWrongIds();
      reviewMessage = "正解したため、復習リストから自動で外しました。";
    } else if (state.wrongIds.has(q.id)) {
      reviewMessage = "この問題は復習リストに入っています。";
    }

    // 結果バナー表示
    el.resultBanner.className = `result-banner ${isCorrect ? "correct" : "wrong"}`;
    el.resultIcon.textContent = isCorrect ? "○" : "×";
    el.resultText.textContent = isCorrect
      ? "正解！"
      : `不正解（正解は ${q.answer_index + 1}）`;
    el.reviewNotice.textContent = reviewMessage;
    el.reviewNotice.classList.toggle("hidden", !reviewMessage);

    // 解説データ表示
    el.paraphraseText.textContent = q.paraphrase;
    el.questionJa.textContent = q.question_ja;
    el.passageJa.innerHTML = renderPassageHtml(q.passage_ja, false);

    // 手動復習トグルボタン
    updateReviewToggleButton(q.id);
    el.btnToggleReview.onclick = () => {
      if (state.wrongIds.has(q.id)) {
        state.wrongIds.delete(q.id);
      } else {
        state.wrongIds.add(q.id);
      }
      saveWrongIds();
      updateReviewToggleButton(q.id);
      updateHeader();
    };

    // 「次の問題へ」ボタンラベル
    const isLast = state.currentIndex === state.queue.length - 1;
    el.btnNext.textContent = isLast ? "結果を見る" : "次の問題へ";

    el.feedbackSection.classList.remove("hidden");
    updateHeader();

    // 根拠ハイライトが見える位置へ軽くスクロール（必要なら結果が見えるように）
    el.resultBanner.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  // イベント登録
  el.btnModeAll.addEventListener("click", () => startMode("all"));
  el.btnModeReview.addEventListener("click", () => startMode("review"));
  el.btnNext.addEventListener("click", () => {
    state.currentIndex += 1;
    renderCurrentQuestion();
  });

  // 初期化
  async function init() {
    state.wrongIds = loadWrongIds();
    showStatus("読み込み中...", "問題データを取得しています。", null, null);

    try {
      const res = await fetch("./questions.json", { cache: "no-store" });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      if (!Array.isArray(data)) {
        throw new Error("questions.json は配列形式である必要があります。");
      }
      state.allQuestions = data;

      // 存在しないIDがlocalStorageに残っていれば掃除
      const validIds = new Set(data.map((q) => q.id));
      let cleaned = false;
      for (const id of [...state.wrongIds]) {
        if (!validIds.has(id)) {
          state.wrongIds.delete(id);
          cleaned = true;
        }
      }
      if (cleaned) saveWrongIds();

      startMode("all");
    } catch (err) {
      showStatus(
        "問題データを読み込めませんでした",
        `ローカルサーバー経由で開いているか確認してください（${err.message}）。`,
        "再読み込み",
        () => init()
      );
    }
  }

  init();
})();
