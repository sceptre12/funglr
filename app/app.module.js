(function (angular) {
  'use strict';

  angular.module('funglr', [
    'ui.router',
    'ui.bootstrap',
    'ngAnimate',
    'ngMessages',
    'funglr.core',
    'funglr.main',
    'funglr.auth',
    'funglr.session',
    'funglr.posts.text',
    'funglr.posts.image',
    'funglr.posts.audio',
    'funglr.comments',
    'funglr.likes',
    'funglr.activity',
    'funglr.reblog',
    'funglr.follow',
    'funglr.feed',
    'funglr.feed.controls',
    'funglr.profile',
    'funglr.dashboard',
  ]);
})(window.angular);
