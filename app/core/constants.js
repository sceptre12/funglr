(function (angular) {
  'use strict';

  var CODES = ['VALIDATION', 'NOT_FOUND', 'FORBIDDEN', 'AUTH', 'CONFLICT', 'QUOTA', 'NOT_IMPLEMENTED'];

  /**
   * The one error type every service throws: `throw new FgError('FORBIDDEN', 'Only the owner can delete')`.
   * `code` is one of FgError.CODES; `details` is optional extra data (VALIDATION: the string[] of errors).
   */
  class FgError extends Error {
    constructor(code, message, details) {
      super(message || code);
      this.name = 'FgError';
      this.code = code;
      this.details = details;
    }
  }
  FgError.CODES = CODES;

  angular
    .module('funglr.core')
    .constant('FgError', FgError)
    // Each collection is written by exactly one service (test fixtures aside):
    // users fgAuth, posts fgPosts, comments fgComments, likes fgLikes, reblogs fgReblogs, follows fgFollow.
    .constant('FG_COLLECTIONS', Object.freeze(['users', 'posts', 'comments', 'likes', 'reblogs', 'follows']));
})(window.angular);
