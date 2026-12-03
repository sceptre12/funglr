(function (angular) {
  'use strict';

  angular.module('funglr.profile').config([
    '$stateProvider',
    function ($stateProvider) {
      $stateProvider.state('funglr.user.profile', {
        url: '/profile/:userId',
        params: { userId: { value: null, squash: true } },
        templateUrl: 'app/profile/profile.html',
        controller: 'FgProfileController',
        controllerAs: 'profile',
      });
    },
  ]);

  angular.module('funglr.profile').run([
    'fgNav',
    function (fgNav) {
      fgNav.register({ id: 'profile', label: 'Profile', state: 'funglr.user.profile', section: 'user', order: 40 });
    },
  ]);
})(window.angular);
