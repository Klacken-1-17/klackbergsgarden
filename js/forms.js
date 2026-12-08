/* Skickar formulär med data-form till Google Apps Script (se google-apps-script/). */
(function () {
  'use strict';

  var ERROR = 'Något gick fel och vi vet inte om formuläret kom fram. ' +
    'Ring oss på <a href="tel:+4622322033">0223-220 33</a> eller mejla ' +
    '<a href="mailto:info@klackbergsgarden.se">info@klackbergsgarden.se</a>.';

  function show(form, html, ok) {
    var box = form.querySelector('.form_status');
    box.className = 'form_status alert ' + (ok ? 'alert-success' : 'alert-danger');
    box.innerHTML = html;
  }

  function checkDates(form) {
    var from = form.elements.incheckning;
    var to = form.elements.utcheckning;
    if (!from || !to) return;
    // sv-SE ger formatet ÅÅÅÅ-MM-DD, samma som datumfälten använder.
    from.min = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' });
    function update() {
      var day = new Date((from.value || from.min) + 'T00:00:00Z');
      day.setUTCDate(day.getUTCDate() + 1);
      to.min = isNaN(day) ? '' : day.toISOString().slice(0, 10);
      var bad = from.value && to.value && to.value <= from.value;
      to.setCustomValidity(bad ? 'Utcheckning måste vara efter incheckning.' : '');
    }
    update();
    from.addEventListener('change', update);
    to.addEventListener('change', update);
  }

  // "Boka"-knapparna går till bokningsformuläret. De på rumskorten väljer också rumstyp.
  var booking = document.querySelector('form[data-form="booking"]');

  function chooseRoom(room) {
    var options = booking.elements.rumstyp.options;
    for (var i = 0; i < options.length; i++) {
      if (options[i].value === room) booking.elements.rumstyp.selectedIndex = i;
    }
  }

  if (booking) {
    var wanted = new URLSearchParams(window.location.search).get('rum');
    if (wanted) chooseRoom(wanted);
    Array.prototype.forEach.call(document.querySelectorAll('[data-room], [data-book]'), function (link) {
      link.addEventListener('click', function (event) {
        event.preventDefault();
        if (link.hasAttribute('data-room')) chooseRoom(link.getAttribute('data-room'));
        document.getElementById('boka').scrollIntoView({ behavior: 'smooth' });
        booking.elements.namn.focus({ preventScroll: true });
      });
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll('form[data-form]'), function (form) {
    checkDates(form);
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var button = form.querySelector('button');
      var label = button.textContent;
      var body = new URLSearchParams(new FormData(form));
      body.set('_form', form.getAttribute('data-form'));
      button.disabled = true;
      button.textContent = 'Skickar…';

      // Adressen läses från attributet: form.action är sidans egen adress om det är tomt.
      Promise.resolve().then(function () {
        var url = form.getAttribute('action');
        if (!url) throw new Error('form_endpoint saknas i _config.yml');
        return fetch(url, { method: 'POST', body: body });
      }).then(function (response) {
        return response.json();
      }).then(function (result) {
        if (!result.ok) throw new Error(result.error);
        form.reset();
        var next = form.getAttribute('data-next');
        if (next) window.location.href = next;
        else show(form, 'Tack för ditt meddelande! Vi återkommer så snart som möjligt.', true);
      }).catch(function (error) {
        console.error(error);
        show(form, ERROR, false);
      }).then(function () {
        button.disabled = false;
        button.textContent = label;
      });
    });
  });
})();
