(function (angular) {
  'use strict';

  // {getItem, setItem, removeItem}. The app uses window.localStorage; specs get an in-memory adapter.
  angular.module('funglr.core').factory('fgStorageAdapter', [
    '$window',
    function ($window) {
      return $window.localStorage;
    },
  ]);
})(window.angular);
