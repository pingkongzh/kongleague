-- Issue #19: Ein Admin, der selbst mitspielt, trägt seine eigenen Partien wie jeder
-- andere Spieler ein. Bisher wurde jedes Resultat eines Admins sofort zum
-- Admin-Entscheid („Vom Admin entschieden“) und war für den Gegner abgeschlossen.
--
-- Neu gilt der Admin-Weg nur bei fremden Partien. Bei eigenen ist ein Admin ein
-- normaler Spieler, auch wenn die Partie angefochten ist: Dann entscheidet ein
-- anderer Admin. Gleiche Regel wie in PR #58 (Bestätigen und Forfait), der
-- submit_result später ganz ersetzt.
do $$
declare
  v_def text;
begin
  v_def := pg_get_functiondef('public.submit_result(uuid, integer, integer)'::regprocedure);
  -- Schon ersetzt (z. B. auf der Testdatenbank durch PR #58): nichts zu tun
  if v_def like '%is_admin() and not v_player%' then
    raise notice 'submit_result behandelt Admins bei eigenen Partien schon als Spieler';
    return;
  end if;
  v_def := replace(v_def,
    E'  if v_admin then\n    if v_season.status <> ''active'' and v_match.status <> ''disputed'' then',
    E'  if v_admin and v_uid not in (v_match.player1_id, v_match.player2_id) then\n    if v_season.status <> ''active'' and v_match.status <> ''disputed'' then');
  if v_def not like '%if v_admin and v_uid not in (v_match.player1_id, v_match.player2_id) then%' then
    raise exception 'submit_result: Stelle für den Admin-Weg nicht gefunden';
  end if;
  execute v_def;
end
$$;
