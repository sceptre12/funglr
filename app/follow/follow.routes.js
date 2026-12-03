(function (angular) {
  'use strict';

  angular.module('funglr.follow').config([
    '$stateProvider',
    function ($stateProvider) {
      $stateProvider.state('funglr.user.people', {
        url: '/people',
        templateUrl: 'app/follow/people.html',
        controller: 'FgPeopleCtrl',
        controllerAs: 'people',
      });
    },
  ]);

  angular.module('funglr.follow').run([
    'fgNav',
    function (fgNav) {
      fgNav.register({ id: 'people', label: 'People', state: 'funglr.user.people', section: 'user', order: 40 });
    },
  ]);
})(window.angular);
