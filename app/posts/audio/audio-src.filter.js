(function (angular) {
  'use strict';

  /**
   * fgAudioSrc: AngularJS marks data: URLs on media elements as "unsafe:". This marks a stored
   * audio data URL as trusted, and only when it really is a data:audio/ URL; anything else is
   * returned unchanged (and so stays sanitized).
   */
  angular.module('funglr.posts.audio').filter('fgAudioSrc', [
    '$sce',
    function ($sce) {
      return function (url) {
        return typeof url === 'string' && /^data:audio\//i.test(url) ? $sce.trustAsResourceUrl(url) : url;
      };
    },
  ]);
})(window.angular);
