(function () {
  'use strict';

  // Розклад: фільтри за жанром, форматом, залом, назвою + дата + пагінація
  var list = document.getElementById('filmList');
  if (list) {
    var genre = document.getElementById('genre');
    var format = document.getElementById('format');
    var hall = document.getElementById('hall');
    var query = document.getElementById('q');
    var empty = document.getElementById('noResults');
    var future = document.getElementById('futureNotice');
    var pagination = document.getElementById('pagination');
    var calendarPick = document.getElementById('calendarPick');
    var cards = Array.prototype.slice.call(list.querySelectorAll('.film'));
    var pageSize = 3;
    var currentPage = 1;
    var currentDateKey = 'today';

    // ключі дат, для яких реально є опублікований розклад
    var supportedDates = { today: true, tomorrow: true };

    var applyDate = function (dateKey) {
      currentDateKey = dateKey;
      var hasSchedule = !!supportedDates[dateKey];
      list.classList.toggle('d-none', !hasSchedule);
      if (pagination) { pagination.classList.toggle('d-none', !hasSchedule); }
      future.classList.toggle('d-none', hasSchedule);
      if (hasSchedule) {
        cards.forEach(function (card) {
          card.querySelectorAll('.times-group').forEach(function (grp) {
            grp.classList.toggle('d-none', grp.dataset.date !== dateKey);
          });
        });
      }
    };

    var renderPage = function (visibleCards) {
      var pageCount = Math.max(1, Math.ceil(visibleCards.length / pageSize));
      if (currentPage > pageCount) { currentPage = pageCount; }
      visibleCards.forEach(function (card, i) {
        var onPage = Math.floor(i / pageSize) + 1 === currentPage;
        card.classList.toggle('d-none', !onPage);
      });
      if (pagination) {
        pagination.innerHTML = '';
        for (var p = 1; p <= pageCount; p++) {
          var li = document.createElement('li');
          li.className = 'page-item' + (p === currentPage ? ' active' : '');
          var a = document.createElement('a');
          a.className = 'page-link';
          a.href = '#';
          a.textContent = String(p);
          (function (pageNum) {
            a.addEventListener('click', function (e) {
              e.preventDefault();
              currentPage = pageNum;
              apply();
            });
          })(p);
          li.appendChild(a);
          pagination.appendChild(li);
        }
      }
    };

    var apply = function () {
      if (!supportedDates[currentDateKey]) { return; }
      var matched = [];
      cards.forEach(function (card) {
        var ok = (!genre.value || card.dataset.genre === genre.value) &&
          (!format.value || card.dataset.format === format.value) &&
          (!hall || !hall.value || card.dataset.hall === hall.value) &&
          (!query.value || card.dataset.title.toLowerCase().indexOf(query.value.trim().toLowerCase()) !== -1);
        card.classList.toggle('filtered-out', !ok);
        if (ok) { matched.push(card); } else { card.classList.add('d-none'); }
      });
      empty.classList.toggle('d-none', matched.length !== 0);
      renderPage(matched);
    };

    [genre, format, hall, query].forEach(function (el) {
      if (el) { el.addEventListener('input', function () { currentPage = 1; apply(); }); }
    });
    document.getElementById('filters').addEventListener('submit', function (e) { e.preventDefault(); currentPage = 1; apply(); });

    document.querySelectorAll('.date-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        document.querySelectorAll('.date-chip').forEach(function (c) {
          c.classList.remove('active');
          c.setAttribute('aria-pressed', 'false');
        });
        chip.classList.add('active');
        chip.setAttribute('aria-pressed', 'true');
        currentPage = 1;
        applyDate(chip.dataset.dateKey);
        apply();
      });
    });

    // мінікалендар: вибір дати синхронізується з чіпами "Сьогодні"/"Завтра", інші дати поки не опубліковані
    if (calendarPick) {
      var todayStr = new Date().toISOString().slice(0, 10);
      var tomorrowStr = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
      calendarPick.value = todayStr;
      calendarPick.min = todayStr;
      calendarPick.addEventListener('change', function () {
        var key = calendarPick.value === todayStr ? 'today' : (calendarPick.value === tomorrowStr ? 'tomorrow' : 'future');
        document.querySelectorAll('.date-chip').forEach(function (c) {
          var active = c.dataset.dateKey === key;
          c.classList.toggle('active', active);
          c.setAttribute('aria-pressed', String(active));
        });
        currentPage = 1;
        applyDate(key);
        apply();
      });
    }

    applyDate('today');
    apply();

    // модальне вікно вибору місць (демонстраційне, без реальної оплати)
    var seatModalEl = document.getElementById('seatModal');
    if (seatModalEl && window.bootstrap) {
      var seatModal = new bootstrap.Modal(seatModalEl);
      var seatTitle = document.getElementById('seatModalTitle');
      var seatMap = document.getElementById('seatMap');
      var seatSummary = document.getElementById('seatSummary');
      var seatConfirm = document.getElementById('seatConfirm');
      var seatRows = 4, seatCols = 6;
      var takenPattern = [2, 9, 14, 20];

      var buildSeatMap = function () {
        seatMap.innerHTML = '';
        for (var i = 0; i < seatRows * seatCols; i++) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'seat-btn' + (takenPattern.indexOf(i) !== -1 ? ' taken' : '');
          btn.textContent = String(i + 1);
          if (takenPattern.indexOf(i) === -1) {
            btn.addEventListener('click', function () {
              this.classList.toggle('selected');
              updateSummary();
            });
          }
          seatMap.appendChild(btn);
        }
      };
      var updateSummary = function () {
        var n = seatMap.querySelectorAll('.seat-btn.selected').length;
        seatSummary.textContent = n === 0 ? 'Місця ще не обрано.' : 'Обрано місць: ' + n + '.';
        seatConfirm.disabled = n === 0;
      };

      document.querySelectorAll('.btn-time').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var film = this.dataset.film;
          var time = this.dataset.time;
          var hallName = this.dataset.hall;
          seatTitle.textContent = film + ' · ' + time + ' · ' + hallName;
          buildSeatMap();
          updateSummary();
          seatConfirm.onclick = function () {
            seatSummary.textContent = 'Місця заброньовано (демонстраційний режим, без реальної оплати).';
            seatConfirm.disabled = true;
          };
          seatModal.show();
        });
      });
    }
  }

  // Контакти: перевірка форми й підтвердження після відправлення
  var form = document.getElementById('contactForm');
  if (form) {
    form.addEventListener('submit', function (e) {
      if (!form.checkValidity()) {
        e.preventDefault();
        form.classList.add('was-validated');
      }
    });

    var params = new URLSearchParams(window.location.search);
    if (params.has('name') && params.has('email')) {
      var box = document.getElementById('thanks');
      var parts = [];
      ['name', 'email', 'phone', 'message'].forEach(function (key) {
        parts.push(key + ': ' + (params.get(key) || '–'));
      });
      box.textContent = 'Дякуємо! Повідомлення відправлено. Передані поля: ' + parts.join('; ');
      box.classList.remove('d-none');
    }
  }

  // Карта: приховуємо декоративну "заглушку"-піна, щойно iframe реально завантажиться
  var mapFrame = document.querySelector('.map-wrap iframe');
  if (mapFrame) {
    mapFrame.addEventListener('load', function () {
      mapFrame.closest('.map-wrap').classList.add('map-wrap--loaded');
    });
  }
})();
