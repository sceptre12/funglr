(function (angular) {
  'use strict';

  angular
    .module('funglr.dashboard')
    .config([
      '$stateProvider',
      function ($stateProvider) {
        $stateProvider.state('funglr.user.dashboard', {
          url: '/dashboard',
          templateUrl: 'app/dashboard/my-posts.html',
          controller: 'FgDashboardController',
          controllerAs: 'dash',
        });
      },
    ])
    .run([
      'fgNav',
      function (fgNav) {
        fgNav.register({ id: 'dashboard', label: 'My posts', state: 'funglr.user.dashboard', section: 'user', order: 40 });
      },
    ]);
})(window.angular);
