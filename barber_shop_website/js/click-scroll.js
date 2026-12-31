// Smooth scrolling and active state for sidebar links.
$(function () {
  var $navLinks = $('#sidebarMenu .nav-link[href^="#"]');
  var targets = $navLinks.map(function () {
    return $(this).attr('href');
  }).get().filter(function (href) {
    return $(href).length > 0;
  });

  function updateActiveLink() {
    var scrollPosition = $(window).scrollTop() + 1;
    var activeTarget = targets[0];

    targets.forEach(function (target) {
      if ($(target).offset().top <= scrollPosition) {
        activeTarget = target;
      }
    });

    $navLinks.removeClass('active').addClass('inactive');
    $navLinks.filter('[href="' + activeTarget + '"]')
      .addClass('active')
      .removeClass('inactive');
  }

  $navLinks.on('click', function (event) {
    var target = $(this).attr('href');
    if (!$(target).length) {
      return;
    }

    event.preventDefault();
    $('html, body').stop().animate({
      scrollTop: $(target).offset().top
    }, 300);
  });

  $(window).on('scroll', updateActiveLink);
  updateActiveLink();
});
