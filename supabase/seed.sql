-- Local sample data. Never run against production.
-- Demo login: demo@scene.test / password123  (hosts "Board Game Night")
-- Every other seeded account also uses password123.

do $$
declare u record;
begin
  for u in select * from (values
    ('00000000-0000-4000-8000-000000000001','demo@scene.test','Alex'),
    ('00000000-0000-4000-8000-000000000002','eats@scene.test','Alamo City Eats'),
    ('00000000-0000-4000-8000-000000000003','live@scene.test','Park Live'),
    ('00000000-0000-4000-8000-000000000004','motor@scene.test','Eastside Motor Club'),
    ('00000000-0000-4000-8000-000000000005','lena@scene.test','Coach Lena'),
    ('00000000-0000-4000-8000-000000000006','dana@scene.test','Dana R.'),
    ('00000000-0000-4000-8000-000000000007','marcus@scene.test','Marcus T.'),
    ('00000000-0000-4000-8000-000000000008','rico@scene.test','Rico V.'),
    ('00000000-0000-4000-8000-000000000009','hoops@scene.test','Westside Hoops'),
    ('00000000-0000-4000-8000-000000000010','grind@scene.test','Grain & Grind'),
    ('00000000-0000-4000-8000-000000000011','tasha@scene.test','Tasha B.'),
    ('00000000-0000-4000-8000-000000000012','omar@scene.test','Omar H.'),
    ('00000000-0000-4000-8000-000000000013','mei@scene.test','Mei L.'),
    ('00000000-0000-4000-8000-000000000014','jules@scene.test','Jules R.'),
    ('00000000-0000-4000-8000-000000000015','priya@scene.test','Priya S.')
  ) as t(uid, mail, name) loop
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', u.uid::uuid, 'authenticated', 'authenticated', u.mail,
      crypt('password123', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', jsonb_build_object('display_name', u.name), now(), now(), '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, created_at, updated_at, last_sign_in_at)
    values (gen_random_uuid(), u.uid::uuid, u.uid, jsonb_build_object('sub', u.uid, 'email', u.mail), 'email', now(), now(), now());
  end loop;
end $$;

-- Events are placed relative to now() so the sample data always looks current.
-- Coordinates are around San Antonio, TX; change them to your launch city.
insert into public.events (id, host_id, title, description, category, visibility, starts_at, ends_at, area_name, lat, lng, rules, tags, capacity) values
('10000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','Hemisfair Food Truck Festival',
 'Forty-two food trucks under the trees at Hemisfair, a beer garden by the fountains, and a live DJ from 2 PM. Lines are shortest before 5.',
 'food','public', now() - interval '5 hours', now() + interval '5 hours','Hemisfair',29.4190,-98.4830,
 '{"All ages","Free entry; food is paid per truck","Dogs on a leash are welcome"}','{"food trucks","festival","tacos","bbq","dessert"}',null),
('10000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003','Winter Lights Concert',
 'Four local acts and a headliner under the light canopy. Doors open 30 minutes early. Food stalls inside the gates.',
 'concert','public', now() + interval '2 hours', now() + interval '7 hours','Pearl',29.4430,-98.4800,
 '{"All ages; under 16 with an adult","Ticketed: $25 at the gate","No glass or outside alcohol"}','{"music","live music","concert","indie"}',4000),
('10000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000004','Evening Cars & Coffee',
 'Open lot meet for anything with wheels: JDM, muscle, classics, EVs, bikes. Coffee cart by the entrance.',
 'carshow','public', now() - interval '1 hour', now() + interval '3 hours','Southtown',29.4105,-98.4950,
 '{"All ages","Free for spectators","No burnouts or revving"}','{"cars","car show","jdm","classic","coffee"}',null),
('10000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000005','Sand Volleyball Open Play',
 'Six-on-six rotating games. Teams are picked on the sand so everyone plays. Nets and balls provided.',
 'sports','public', now() + interval '1 hour', now() + interval '4 hours','Woodlawn Lake',29.4510,-98.5370,
 '{"Intermediate level and up","Ages 16+","Bring water and sunscreen"}','{"volleyball","sand volleyball","sports","pickup"}',24),
('10000000-0000-4000-8000-000000000005','00000000-0000-4000-8000-000000000006','Founders Evening: Pitch Practice',
 'Small room, honest feedback. Each founder gets three minutes to pitch and five minutes of questions.',
 'business','private', now() + interval '2 hours', now() + interval '4 hours','Downtown',29.4260,-98.4890,
 '{"Founders and early-stage team members","Bring a 3-minute pitch"}','{"business","startup","networking","pitch"}',25),
('10000000-0000-4000-8000-000000000006','00000000-0000-4000-8000-000000000010','Latte Art Throwdown',
 'Bracket-style latte art battle. Twelve baristas, three judges, crowd vote in the final.',
 'coffee','public', now() + interval '3 hours', now() + interval '5 hours','Tobin Hill',29.4405,-98.4950,
 '{"All ages","Free to watch","Baristas: sign up at the door"}','{"coffee","latte","barista","competition"}',null),
('10000000-0000-4000-8000-000000000007','00000000-0000-4000-8000-000000000007','Rooftop Sunset Hang',
 'Low-key rooftop hang to catch the sunset. Speaker, string lights, and snacks. Come meet people.',
 'hangout','private', now() - interval '20 minutes', now() + interval '3 hours','River Walk',29.4235,-98.4875,
 '{"21+ (ID checked at the door)","Bring a drink to share"}','{"hang out","rooftop","sunset","chill"}',30),
('10000000-0000-4000-8000-000000000008','00000000-0000-4000-8000-000000000009','3v3 Basketball Tournament',
 'Thirty-two teams, single elimination. DJ and food truck on site.',
 'sports','public', now() - interval '4 hours', now() + interval '2 hours','Alamo Heights',29.4850,-98.4650,
 '{"Players: registration closed","Spectators: free, all ages"}','{"basketball","sports","tournament","hoops"}',null),
('10000000-0000-4000-8000-000000000009','00000000-0000-4000-8000-000000000008','Classics & Lowriders Meetup',
 'Hydraulics demo, classic restorations, and carne asada. Small, invite-based crowd.',
 'carshow','private', now() + interval '2 hours', now() + interval '5 hours','Southside',29.3800,-98.4900,
 '{"Show cars registered in advance","Spectators welcome after approval"}','{"cars","car show","lowrider","classic"}',40),
('10000000-0000-4000-8000-000000000010','00000000-0000-4000-8000-000000000001','Board Game Night',
 'Catan, Codenames, and whatever you bring. Pizza ordered at 7:30.',
 'hangout','private', now() + interval '3 hours', now() + interval '7 hours','Monte Vista',29.4600,-98.5050,
 '{"Friends and friends of friends","Bring a game or a snack"}','{"board games","games","hang out"}',10);

insert into public.event_locations (event_id, address, lat, lng) values
('10000000-0000-4000-8000-000000000001','Hemisfair Civic Park, 434 S Alamo St',29.4190,-98.4830),
('10000000-0000-4000-8000-000000000002','Pearl Park lawn, 303 Pearl Pkwy',29.4425,-98.4795),
('10000000-0000-4000-8000-000000000003','Blue Star lot, 1414 S Alamo St',29.4105,-98.4950),
('10000000-0000-4000-8000-000000000004','Woodlawn Lake sand courts, 1103 Cincinnati Ave',29.4510,-98.5370),
('10000000-0000-4000-8000-000000000005','212 Houston St, Suite 4',29.4262,-98.4893),
('10000000-0000-4000-8000-000000000006','Grain & Grind, 48 Main Ave',29.4405,-98.4950),
('10000000-0000-4000-8000-000000000007','Rooftop at 9 Navarro St (buzz #9)',29.4243,-98.4890),
('10000000-0000-4000-8000-000000000008','Alamo Heights courts, 6501 N New Braunfels Ave',29.4850,-98.4650),
('10000000-0000-4000-8000-000000000009','Rico''s Garage, 77 Military Dr',29.3800,-98.4900),
('10000000-0000-4000-8000-000000000010','31 Mistletoe Ave, Apt 2B',29.4605,-98.5055);

-- Crowd sizes for the big public events (spread across sample guests).
insert into public.reservations (event_id, user_id, party_size, arrive_at)
select e, u, 8, null
from unnest(array['10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002',
                  '10000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000008']::uuid[]) e,
     unnest(array['00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000012',
                  '00000000-0000-4000-8000-000000000013','00000000-0000-4000-8000-000000000014',
                  '00000000-0000-4000-8000-000000000015']::uuid[]) u;

-- Requests waiting for the demo user to approve.
insert into public.reservations (event_id, user_id, party_size, note, arrive_at) values
('10000000-0000-4000-8000-000000000010','00000000-0000-4000-8000-000000000011',2,'Bringing Catan: Seafarers!', now() + interval '3 hours 30 minutes'),
('10000000-0000-4000-8000-000000000010','00000000-0000-4000-8000-000000000012',1,'Friend of Mei''s, first time', now() + interval '4 hours'),
('10000000-0000-4000-8000-000000000010','00000000-0000-4000-8000-000000000014',1,'', now() + interval '5 hours');
