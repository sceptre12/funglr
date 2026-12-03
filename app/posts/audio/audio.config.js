(function (angular) {
  'use strict';

  var MAX_BYTES = 1024 * 1024;

  function validate(fields) {
    var f = fields || {};
    var errors = [];
    if (!f.title || !String(f.title).trim()) errors.push('A title is required.');
    var media = f.media;
    if (!media) {
      errors.push('An audio file is required.');
    } else {
      if (typeof media.mime !== 'string' || media.mime.indexOf('audio/') !== 0) errors.push('The file must be audio.');
      if (media.size > MAX_BYTES) errors.push('The audio file must be at most 1 MB.');
    }
    return errors;
  }

  angular.module('funglr.posts.audio').constant('FG_AUDIO_MAX_BYTES', MAX_BYTES);

  angular.module('funglr.posts.audio').run([
    'fgPostTypes',
    function (fgPostTypes) {
      fgPostTypes.register('audio', {
        label: 'Audio',
        icon: 'glyphicon glyphicon-headphones',
        formTemplateUrl: 'app/posts/audio/audio-form.html',
        formController: 'AudioFormCtrl',
        bodyTemplateUrl: 'app/posts/audio/audio-body.html',
        validate: validate,
      });
    },
  ]);
})(window.angular);
