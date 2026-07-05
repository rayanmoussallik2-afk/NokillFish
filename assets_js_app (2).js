    event.preventDefault();
      const $form = $(this);
      const $name = $("#newsletterName");

      let valid = true;
      setFieldState($name, $name.val().trim().length < 3 ? "Le nom doit contenir au moins 3 caracteres." : "");
      setFieldState($theme, $theme.val() ? "" : "Veuillez choisir un theme.");
      valid = !$(".is-invalid").length;

      if (!valid) {
      if ($form.find(".is-invalid").length) {
        setFeedback("#newsletterFeedback", "Le formulaire contient des erreurs.", "error");
      event.preventDefault();
      const $form = $(this);
      const $title = $("#articleTitle");

      if ($(".is-invalid").length) {
      if ($form.find(".is-invalid").length) {
        setFeedback("#articleFeedback", "Merci de corriger les erreurs avant de publier.", "error");
      event.preventDefault();
      const $form = $(this);
      const $title = $("#mediaTitle");

      if ($(".is-invalid").length) {
      if ($form.find(".is-invalid").length) {
        setFeedback("#mediaFeedback", "Impossible de publier tant que les champs sont invalides.", "error");
      event.preventDefault();
      const $form = $(this);
      const $name = $("#registerName");

      if ($(".is-invalid").length) {
      if ($form.find(".is-invalid").length) {
        setFeedback("#registerFeedback", "Inscription impossible. Merci de corriger les erreurs.", "error");
      event.preventDefault();
      const $form = $(this);
      const $email = $("#loginEmail");

      if ($(".is-invalid").length) {
      if ($form.find(".is-invalid").length) {
        setFeedback("#loginFeedback", "Veuillez completer le formulaire correctement.", "error");
      event.preventDefault();
      const $form = $(this);
      const $name = $("#eventMemberName");

      if ($(".is-invalid").length) {
      if ($form.find(".is-invalid").length) {
        setFeedback("#eventFeedback", "Le formulaire d'inscription contient des erreurs.", "error");
      event.preventDefault();
      const $form = $(this);
      const $name = $("#contactName");

      if ($(".is-invalid").length) {
      if ($form.find(".is-invalid").length) {
        setFeedback("#contactFeedback", "Message non envoye. Corrigez les erreurs.", "error");}}}}}}}}}}}}}}