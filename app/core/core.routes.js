(function (angular) {
  'use strict';

  /**
   * Layout states (frozen). Every page state is a child of `funglr`; signed-in pages are children of
   * `funglr.user`, whose resolve rejects with 'AUTH_REQUIRED' when nobody is signed in.
   * The header and footer views load app/main/include/nav.html and footer.html (owned by app/main).
   * Feature states are registered by each feature in app/<f>/<f>.routes.js.
   */
  angular
    .module('funglr.core')
    .config([
      '$stateProvider',
      '$urlRouterProvider',
      function ($stateProvider, $urlRouterProvider) {
        $urlRouterProvider.otherwise('/home');
        $stateProvider
          .state('funglr', {
            abstract: true,
            views: {
              header: { templateUrl: 'app/main/include/nav.html' },
              '': { templateUrl: 'app/core/layout/main.html' },
              footer: { templateUrl: 'app/main/include/footer.html' },
            },
          })
          .state('funglr.user', {
            abstract: true,
            url: '/user',
            template: '<ui-view></ui-view>',
            resolve: {
              currentUser: [
                'fgGuard',
                function (fgGuard) {
                  return fgGuard.requireUser();
                },
              ],
            },
          });
      },
    ]);
})(window.angular);
