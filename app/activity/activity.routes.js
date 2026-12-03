(function (angular) {
  'use strict';

  angular.module('funglr.activity').config([
    '$stateProvider',
    function ($stateProvider) {
      $stateProvider.state('funglr.user.activity', {
        url: '/activity',
        templateUrl: 'app/activity/activity.html',
        controller: 'fgActivityCtrl',
        controllerAs: 'vm',
      });
    },
  ]);

  angular.module('funglr.activity').run([
    'fgNav',
    function (fgNav) {
      fgNav.register({ id: 'activity', label: 'Activity', state: 'funglr.user.activity', section: 'user', order: 30 });
    },
  ]);
})(window.angular);
