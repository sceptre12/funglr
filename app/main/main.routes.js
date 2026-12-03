(function (angular) {
  'use strict';

  angular
    .module('funglr.main')
    .config([
      '$stateProvider',
      function ($stateProvider) {
        $stateProvider
          .state('funglr.home', { url: '/home', templateUrl: 'app/main/views/main.html' })
          .state('funglr.about', { url: '/about', templateUrl: 'app/main/views/about.html' })
          .state('funglr.contact', { url: '/contact', templateUrl: 'app/main/views/contact.html' });
      },
    ])
    .run([
      'fgNav',
      function (fgNav) {
        fgNav.register({ id: 'main-home', label: 'Home', state: 'funglr.home', section: 'public', order: 10 });
        fgNav.register({ id: 'main-about', label: 'About', state: 'funglr.about', section: 'public', order: 20 });
        fgNav.register({ id: 'main-contact', label: 'Contact', state: 'funglr.contact', section: 'public', order: 30 });
      },
    ]);
})(window.angular);
