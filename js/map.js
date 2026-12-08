/* Visar kartan när besökaren klickar på "Visa karta". */
(function () {
  'use strict';

  Array.prototype.forEach.call(document.querySelectorAll('[data-map]'), function (box) {
    box.querySelector('.map_btn').addEventListener('click', function () {
      var map = document.createElement('iframe');
      map.src = box.getAttribute('data-map');
      map.title = 'Karta till Klackbergsgården';
      map.tabIndex = 0;
      map.allowFullscreen = true;
      map.referrerPolicy = 'no-referrer-when-downgrade';
      box.innerHTML = '';
      box.appendChild(map);
      map.focus();
    });
  });
})();
