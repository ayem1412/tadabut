# Changelog

## [1.3.0](https://github.com/ayem1412/tadabut/compare/v1.2.1...v1.3.0) (2026-12-09)


### Features

* keep open rows when setData changes only other rows ([#217](https://github.com/ayem1412/tadabut/issues/217)) ([c73579d](https://github.com/ayem1412/tadabut/commit/c73579d80156946dcc8ab4c26dcd5863c2cfb329))
* pass className, style and id to the React wrapper ([#219](https://github.com/ayem1412/tadabut/issues/219)) ([cae400f](https://github.com/ayem1412/tadabut/commit/cae400fc8c7636e65302665a9946aa11dc048c94))


### Performance Improvements

* build the regex of a pattern once ([#225](https://github.com/ayem1412/tadabut/issues/225)) ([b840f7c](https://github.com/ayem1412/tadabut/commit/b840f7ca813abaef416842601a3b1ddc863a5302))
* count the footer totals again only when the rows change ([#222](https://github.com/ayem1412/tadabut/issues/222)) ([e105108](https://github.com/ayem1412/tadabut/commit/e105108f7c2503eada02e41cee0971f58876bbe9))
* count the header checkbox again only when the ticks or the rows change ([#223](https://github.com/ayem1412/tadabut/issues/223)) ([fef0e7e](https://github.com/ayem1412/tadabut/commit/fef0e7e43c87435778ccfe66ace8d1f9618797f5))
* find rows by id from one map instead of scanning the table ([#221](https://github.com/ayem1412/tadabut/issues/221)) ([33d3475](https://github.com/ayem1412/tadabut/commit/33d3475c1018b616b237569def39c156d2371fbc))
* find the first visible column once when naming the rows ([#224](https://github.com/ayem1412/tadabut/issues/224)) ([a4a6821](https://github.com/ayem1412/tadabut/commit/a4a682127d90b4b45121d781bf6d3be199261da2))

## [1.2.1](https://github.com/ayem1412/tadabut/compare/v1.2.0...v1.2.1) (2026-12-08)


### Bug Fixes

* go back a page when the last page of a server table empties ([#190](https://github.com/ayem1412/tadabut/issues/190)) ([3dc962f](https://github.com/ayem1412/tadabut/commit/3dc962fb9c346388246c76204362d84f0d815de0))
* keep checking pattern on browsers without the v flag ([#216](https://github.com/ayem1412/tadabut/issues/216)) ([84dae92](https://github.com/ayem1412/tadabut/commit/84dae92c8692199e19481ac7860ad47f3ee8c35f))
* keep the cursor after the point when a money input start with "." ([#188](https://github.com/ayem1412/tadabut/issues/188)) ([2b87a1a](https://github.com/ayem1412/tadabut/commit/2b87a1a89e394e6f5ca9c2c5e75a78442a1c152b))
* keep the footer working when a totals render throws ([#214](https://github.com/ayem1412/tadabut/issues/214)) ([c512d4e](https://github.com/ayem1412/tadabut/commit/c512d4ed4816d963514090742fe72c6dcad372b7))
* load the rows once when Vue rebuilds the table ([#213](https://github.com/ayem1412/tadabut/issues/213)) ([d8419b7](https://github.com/ayem1412/tadabut/commit/d8419b7e1090fcb99a7238d84a926d9c7bd062a1))
* mark the React component as a client component ([#193](https://github.com/ayem1412/tadabut/issues/193)) ([eafa744](https://github.com/ayem1412/tadabut/commit/eafa74453b312bd9ef363ead1873723d4ded5c86))
* refuse dates past the year 9999 ([#212](https://github.com/ayem1412/tadabut/issues/212)) ([4d861b7](https://github.com/ayem1412/tadabut/commit/4d861b779e49fc0262ee46adea81a598459d8ad3))
* report errors from Save, Add and Delete buttons ([#211](https://github.com/ayem1412/tadabut/issues/211)) ([8bcfdf0](https://github.com/ayem1412/tadabut/commit/8bcfdf0596592a652ebca60db2301c0c356494a5))
* shift searchCols past the checkbox and detail columns ([#191](https://github.com/ayem1412/tadabut/issues/191)) ([ffae850](https://github.com/ayem1412/tadabut/commit/ffae85041a9a0a6b8d574a7852f73b8d4eb46f7b))
* shift searchCols past the checkbox and detail columns ([#192](https://github.com/ayem1412/tadabut/issues/192)) ([bbad3a0](https://github.com/ayem1412/tadabut/commit/bbad3a0711bca5e20846e9c57718fdbd6e4cc27e))

## [1.2.0](https://github.com/ayem1412/tadabut/compare/v1.1.8...v1.2.0) (2026-12-07)


### Features

* let select and deselect take one id, and say if a detail opened or closed ([#183](https://github.com/ayem1412/tadabut/issues/183)) ([8ce00cc](https://github.com/ayem1412/tadabut/commit/8ce00cce85da8a48724e2d1aab5392dacb555cc9))
* **vue:** give the detail slot the abort signal and let it come and go ([#180](https://github.com/ayem1412/tadabut/issues/180)) ([6cc7c08](https://github.com/ayem1412/tadabut/commit/6cc7c0850404291a8773280762be5c27a54d583b))


### Bug Fixes

* take the user back to the open row when Edit is refused ([#187](https://github.com/ayem1412/tadabut/issues/187)) ([b7ced04](https://github.com/ayem1412/tadabut/commit/b7ced040863756b995d999fb34f7006b8352758c))
* tell screen readers which fields are required && show the text when an icon is empty ([#185](https://github.com/ayem1412/tadabut/issues/185)) ([6f44e8e](https://github.com/ayem1412/tadabut/commit/6f44e8e097d3331d1de68da22ee64206950f515d))
* throw in updateRow and removeRow when the table has no rowId ([#182](https://github.com/ayem1412/tadabut/issues/182)) ([d96faef](https://github.com/ayem1412/tadabut/commit/d96faefb499a8b3d801a8af13da9cbfed19637de))

## [1.1.8](https://github.com/ayem1412/tadabut/compare/v1.1.7...v1.1.8) (2026-12-04)


### Bug Fixes

* **texts:** use "Could not load the details." like the other messages ([#177](https://github.com/ayem1412/tadabut/issues/177)) ([437f971](https://github.com/ayem1412/tadabut/commit/437f971ef4fd8a3dba562649b5fd9f83d0ba1645))


### Performance Improvements

* let bundlers drop the core when only html or a formatter is imported ([#171](https://github.com/ayem1412/tadabut/issues/171)) ([f4b2eb4](https://github.com/ayem1412/tadabut/commit/f4b2eb4269001471f4f3f68fb77e2cf05af3fca3))

## [1.1.7](https://github.com/ayem1412/tadabut/compare/v1.1.6...v1.1.7) (2026-12-04)


### Performance Improvements

* check the ids of insertRow against one Set, not one table scan per row ([#168](https://github.com/ayem1412/tadabut/issues/168)) ([1333a1f](https://github.com/ayem1412/tadabut/commit/1333a1f6c25ff1528af329f8f4d27703489ce282))
* **columns:** find a fixed select's labels with a Map, not a search for every cell ([#169](https://github.com/ayem1412/tadabut/issues/169)) ([a3033c6](https://github.com/ayem1412/tadabut/commit/a3033c6f2528003369acce4410bbb6ea84d2858c))
* **current-row:** look a row up without copying the whole table ([#165](https://github.com/ayem1412/tadabut/issues/165)) ([d49fafe](https://github.com/ayem1412/tadabut/commit/d49fafecc6d7d1c555340d22247dae60ac35ed50))
* **editing:** wait for typing to stop before reloading a select that depends on a text field ([#163](https://github.com/ayem1412/tadabut/issues/163)) ([47fc6cd](https://github.com/ayem1412/tadabut/commit/47fc6cd823605c86a256d55ff004599c1dbf169d))
* forget only the removed row after removeRow and delete, not the whole table ([#166](https://github.com/ayem1412/tadabut/issues/166)) ([20c4f6d](https://github.com/ayem1412/tadabut/commit/20c4f6d1b77ae9d51b45a50ebce24edfa838c960))
* **react:** don't load the rows a second time right after building the table ([#161](https://github.com/ayem1412/tadabut/issues/161)) ([bcf626b](https://github.com/ayem1412/tadabut/commit/bcf626bf340595d5066bdf8f532b49fcf994fabc))
* redraw only the page, not sort and search again, when Cancel or No puts a row back ([#167](https://github.com/ayem1412/tadabut/issues/167)) ([f1b27f3](https://github.com/ayem1412/tadabut/commit/f1b27f398c78e9d5a9862027297b63cec5786880))
* remember where each row was found, so one save doesn't scan the table 7 times ([#164](https://github.com/ayem1412/tadabut/issues/164)) ([61b7da7](https://github.com/ayem1412/tadabut/commit/61b7da7a05caefed35b5be01258de684f7e4ccec))

## [1.1.6](https://github.com/ayem1412/tadabut/compare/v1.1.5...v1.1.6) (2026-12-03)


### Bug Fixes

* count your own columns in every shape of dataTables.order ([#144](https://github.com/ayem1412/tadabut/issues/144)) ([7f26aea](https://github.com/ayem1412/tadabut/commit/7f26aeacd93a22fd497e311f951e181e29c6dd59))
* do nothing when a method is called after destroy() ([#148](https://github.com/ayem1412/tadabut/issues/148)) ([c7c0ed7](https://github.com/ayem1412/tadabut/commit/c7c0ed78d878ed53ccfb6df8cce264d93277b856))
* don't read '1:30 PM' or '12:30:5' as a 24-hour time ([#151](https://github.com/ayem1412/tadabut/issues/151)) ([eb755c0](https://github.com/ayem1412/tadabut/commit/eb755c0efe58e8270d40ce605b000369029143f5))
* find the smallest and biggest total without a spread, so big tables don't crash ([#153](https://github.com/ayem1412/tadabut/issues/153)) ([dc141dc](https://github.com/ayem1412/tadabut/commit/dc141dce6aa055b554bc83524551da983e0e0d8c))
* format NaN, Infinity, huge numbers and tiny negatives in money cells ([#155](https://github.com/ayem1412/tadabut/issues/155)) ([6ee6803](https://github.com/ayem1412/tadabut/commit/6ee6803f9d8d0aea1df1f8cd81311428d5f17f21))
* hand out copies of rows everywhere, and keep copies of the rows given ([#142](https://github.com/ayem1412/tadabut/issues/142)) ([01de09a](https://github.com/ayem1412/tadabut/commit/01de09a155812d4d323ef112c370676bc872618b))
* let html` take elements and lists of elements ([#147](https://github.com/ayem1412/tadabut/issues/147)) ([c1b06cc](https://github.com/ayem1412/tadabut/commit/c1b06cc38db157df9b65c867bfeea21519d84df8))
* lock a row deleted from code when its page is first shown ([#152](https://github.com/ayem1412/tadabut/issues/152)) ([e94abca](https://github.com/ayem1412/tadabut/commit/e94abca6de3678cd0935b011eedea4903805754c))
* put the Total label in the first visible column ([#158](https://github.com/ayem1412/tadabut/issues/158)) ([010de6f](https://github.com/ayem1412/tadabut/commit/010de6fd9c1c91fce1eefab70c294e180548c606))
* read dates in the years 0000 to 0099 ([#156](https://github.com/ayem1412/tadabut/issues/156)) ([b2e122c](https://github.com/ayem1412/tadabut/commit/b2e122c41e29b4d1c69e9df7b431495698dcd932))
* round totals and money half away from zero, the same for negatives ([#154](https://github.com/ayem1412/tadabut/issues/154)) ([3201f27](https://github.com/ayem1412/tadabut/commit/3201f27a50f6ba45146ec96321840c8040526a15))
* show a message when your own validate throws, instead of failing the save ([#149](https://github.com/ayem1412/tadabut/issues/149)) ([cdc98ec](https://github.com/ayem1412/tadabut/commit/cdc98ec34edef69834c25dd9c1a5243a2cfbb836))
* show the fallback text when an Error has no message ([#157](https://github.com/ayem1412/tadabut/issues/157)) ([3734e17](https://github.com/ayem1412/tadabut/commit/3734e1717a7125c092b4c8baf0f15b69197dfc55))
* **texts:** use the singular when the length is 1 ([#160](https://github.com/ayem1412/tadabut/issues/160)) ([fd84d1f](https://github.com/ayem1412/tadabut/commit/fd84d1f0bb07a298770b8c27f4442f5dbfff9de2))
* throw when data or setData has the same id twice ([#150](https://github.com/ayem1412/tadabut/issues/150)) ([2b30382](https://github.com/ayem1412/tadabut/commit/2b3038222c20183e8724599c772a2c3ad8eeab4a))
* **vue:** give &lt;Tadabut&gt; a single root element so v-show and Transition work ([#159](https://github.com/ayem1412/tadabut/issues/159)) ([5ea2a28](https://github.com/ayem1412/tadabut/commit/5ea2a28519e49a960815ce4153754e2520bfae34))

## [1.1.5](https://github.com/ayem1412/tadabut/compare/v1.1.4...v1.1.5) (2026-12-02)


### Bug Fixes

* keep a custom editor's own aria-describedby when an error shows and goes away ([#130](https://github.com/ayem1412/tadabut/issues/130)) ([05520ca](https://github.com/ayem1412/tadabut/commit/05520cab4249386f6a3d5b9939e15f2c99e63857))
* keep the focus in place after Edit, Save, Cancel, Escape and No ([#132](https://github.com/ayem1412/tadabut/issues/132)) ([eb14598](https://github.com/ayem1412/tadabut/commit/eb1459882a7aae4755dd17621883053dbfd86de3))
* let Escape cancel on the row's buttons and answer No to the delete question ([#131](https://github.com/ayem1412/tadabut/issues/131)) ([f8ec545](https://github.com/ayem1412/tadabut/commit/f8ec5451bde817c90d4ca9d3c116e0d2d1488916))
* let screen readers read out save, add, delete and detail errors ([#129](https://github.com/ayem1412/tadabut/issues/129)) ([05e81e7](https://github.com/ayem1412/tadabut/commit/05e81e79185183d6e9e0f5fba222e7044661ab0d))
* name each field in an open row after its column, for screen readers ([#127](https://github.com/ayem1412/tadabut/issues/127)) ([6c8b3a1](https://github.com/ayem1412/tadabut/commit/6c8b3a1b5737e6f43e74d0350911018f613a8789))
* name each row's checkbox and buttons after the row, for screen readers ([#133](https://github.com/ayem1412/tadabut/issues/133)) ([b974202](https://github.com/ayem1412/tadabut/commit/b9742025b2001670479a2d01a2927f448809399f))

## [1.1.4](https://github.com/ayem1412/tadabut/compare/v1.1.3...v1.1.4) (2026-12-01)


### Bug Fixes

* accept promise-like answers from a select's options function ([#123](https://github.com/ayem1412/tadabut/issues/123)) ([dcc0a87](https://github.com/ayem1412/tadabut/commit/dcc0a8762902585923d848d3b9631243eb3be614))
* clear the selects below one whose value is not in its list ([#117](https://github.com/ayem1412/tadabut/issues/117)) ([a06eda8](https://github.com/ayem1412/tadabut/commit/a06eda82114bb9f1fc3fab6a39bca99f2528a9b6))
* ignore the seconds of time limits when seconds is off ([#120](https://github.com/ayem1412/tadabut/issues/120)) ([c99c8b2](https://github.com/ayem1412/tadabut/commit/c99c8b2f0073b1590e345ade78aadc2bbd38d284))
* keep a read-only select when the select it depends on changes ([#111](https://github.com/ayem1412/tadabut/issues/111)) ([d0b9062](https://github.com/ayem1412/tadabut/commit/d0b9062092c5bfabb76cfa7c510030211abd9b04))
* keep the money cursor in place when a typed minus or point is dropped ([#124](https://github.com/ayem1412/tadabut/issues/124)) ([69b2c5c](https://github.com/ayem1412/tadabut/commit/69b2c5c995923bc3f35d2d0e066873f475a950a8))
* leave the row closed when an editor throws while it opens ([#118](https://github.com/ayem1412/tadabut/issues/118)) ([ffed096](https://github.com/ayem1412/tadabut/commit/ffed096f8ec28a8ae7805a7de2e6fdae4842bda5))
* let Enter confirm Chinese, Japanese and Korean typing without sa… ([#114](https://github.com/ayem1412/tadabut/issues/114)) ([63418cd](https://github.com/ayem1412/tadabut/commit/63418cd3e68f03808b8701723cb6e67eb8955de5))
* let Enter type a new line in a textarea or editable element ([#125](https://github.com/ayem1412/tadabut/issues/125)) ([67b2733](https://github.com/ayem1412/tadabut/commit/67b2733b7a8b90d31c8e4ee8d03ddc07db696d77))
* make required do nothing on a checkbox, as documented ([#115](https://github.com/ayem1412/tadabut/issues/115)) ([b0acd1e](https://github.com/ayem1412/tadabut/commit/b0acd1e2e0b06864e1e1b17955930cc4e7dc681d))
* open the money editor when the value is missing or text. ([#108](https://github.com/ayem1412/tadabut/issues/108)) ([466639b](https://github.com/ayem1412/tadabut/commit/466639bb99c08f1d24a406dea6d89b28f2c5749c))
* read group marks in a pasted money amount ([#110](https://github.com/ayem1412/tadabut/issues/110)) ([9c4a194](https://github.com/ayem1412/tadabut/commit/9c4a194bb77c97e6f3e2e5647c1893f8b20fb765))
* refuse a number between two steps when step is set ([#121](https://github.com/ayem1412/tadabut/issues/121)) ([b337e39](https://github.com/ayem1412/tadabut/commit/b337e39ffb2b988349075b4f9e3bd0035fc70fbb))
* save once when Enter is held down ([#113](https://github.com/ayem1412/tadabut/issues/113)) ([edd8e69](https://github.com/ayem1412/tadabut/commit/edd8e694bb3d67a79e21d6185e91fc895cbf48f0))
* show an error for text a number input can't read ([#112](https://github.com/ayem1412/tadabut/issues/112)) ([d3cba40](https://github.com/ayem1412/tadabut/commit/d3cba409c7b2710ed809ff0a4d01a31b86ffeefe))
* show money limits in error messages in the column's money format ([#122](https://github.com/ayem1412/tadabut/issues/122)) ([5ace8e0](https://github.com/ayem1412/tadabut/commit/5ace8e048e6ba8f690e91414397cb12675875e38))
* throw a clear error for a money decimals out of range ([#119](https://github.com/ayem1412/tadabut/issues/119)) ([cf4ea35](https://github.com/ayem1412/tadabut/commit/cf4ea35df8b87ab48d3a4e4d060a7b20e7dd74cd))

## [1.1.3](https://github.com/ayem1412/tadabut/compare/v1.1.2...v1.1.3) (2026-11-27)


### Bug Fixes

* ignore an old delete after the rows were replaced ([#97](https://github.com/ayem1412/tadabut/issues/97)) ([6bf6489](https://github.com/ayem1412/tadabut/commit/6bf648954de37268788dae852e0b21364faaeda8))
* keep saved rows when a server load fails ([#102](https://github.com/ayem1412/tadabut/issues/102)) ([277fdee](https://github.com/ayem1412/tadabut/commit/277fdee2d94543d92fd72da9bcdefeb6b4ac4013))
* keep saves, adds and deletes running when the server page reloads ([#107](https://github.com/ayem1412/tadabut/issues/107)) ([7fa12c7](https://github.com/ayem1412/tadabut/commit/7fa12c778d7c1b472500f916f7cd157aa391b9ae))
* refresh ticked rows when their page loads again in server mode ([#105](https://github.com/ayem1412/tadabut/issues/105)) ([c52d186](https://github.com/ayem1412/tadabut/commit/c52d186b347b22c60d5a26c1857ee61439cf4ccf))
* refuse a saved row whose id changed ([#100](https://github.com/ayem1412/tadabut/issues/100)) ([df17e9f](https://github.com/ayem1412/tadabut/commit/df17e9fbd996e0d9c05e8f80acb1ffe269c5e13b))
* refuse an added row whose id is already in the table ([#103](https://github.com/ayem1412/tadabut/issues/103)) ([9128b12](https://github.com/ayem1412/tadabut/commit/9128b128f197c65258dfbe3d9bfd201553934f16))
* show an error when the server reply has the wrong shape ([#106](https://github.com/ayem1412/tadabut/issues/106)) ([76d82a9](https://github.com/ayem1412/tadabut/commit/76d82a9f56795ebac9019ba3f51e551046dd8c6b))
* show the error when server throws before it returns a promise ([#104](https://github.com/ayem1412/tadabut/issues/104)) ([36a95b4](https://github.com/ayem1412/tadabut/commit/36a95b4a734f24a6f6d349052c82d2127d889398))
* update selected totals after a save ([#101](https://github.com/ayem1412/tadabut/issues/101)) ([41c5782](https://github.com/ayem1412/tadabut/commit/41c5782d1eeba24f9a0d8bb82f26aeccbd56ee17))

## [1.1.2](https://github.com/ayem1412/tadabut/compare/v1.1.1...v1.1.2) (2026-11-26)


### Bug Fixes

* accept text and fragments from render ([#94](https://github.com/ayem1412/tadabut/issues/94)) ([5aee5c0](https://github.com/ayem1412/tadabut/commit/5aee5c0f35db55eafce172645ba10b95d36d80ae))
* keep the auto row when an edit is refused ([#91](https://github.com/ayem1412/tadabut/issues/91)) ([8e51d84](https://github.com/ayem1412/tadabut/commit/8e51d840352ace1b9f5dc024ec7142913ebd8d92))
* make check all work when the table scrolls ([#93](https://github.com/ayem1412/tadabut/issues/93)) ([d2b4f19](https://github.com/ayem1412/tadabut/commit/d2b4f1989230d19533096d5bcc26199fe4068a69))
* **react:** use the latest props when the table rebuilds ([#95](https://github.com/ayem1412/tadabut/issues/95)) ([e4d22a2](https://github.com/ayem1412/tadabut/commit/e4d22a277c2be2765a25057b29b68933ad030f16))
* show column titles as text ([#96](https://github.com/ayem1412/tadabut/issues/96)) ([3931426](https://github.com/ayem1412/tadabut/commit/39314262ff407180b88001d48d37d9b13fc9a946))

## [1.1.1](https://github.com/ayem1412/tadabut/compare/v1.1.0...v1.1.1) (2026-11-26)


### Bug Fixes

* make vue an optional peer dependency ([#89](https://github.com/ayem1412/tadabut/issues/89)) ([c67645c](https://github.com/ayem1412/tadabut/commit/c67645cc426ea586f5061f28bb23983b5602ab50))

## [1.1.0](https://github.com/ayem1412/tadabut/compare/v1.0.0...v1.1.0) (2026-11-25)


### Features

* server-side mode ([#79](https://github.com/ayem1412/tadabut/issues/79)) ([001025f](https://github.com/ayem1412/tadabut/commit/001025f2458f187fcdce3482350326da95d7c8e1))
* Vue component ([#83](https://github.com/ayem1412/tadabut/issues/83)) ([27337cf](https://github.com/ayem1412/tadabut/commit/27337cf301c32c4233d65aea0717e638787f1f85))

## [1.0.0](https://github.com/ayem1412/tadabut/compare/v0.8.0...v1.0.0) (2026-11-23)


### Features

* icons instead of text on the buttons ([#72](https://github.com/ayem1412/tadabut/issues/72)) ([ad81912](https://github.com/ayem1412/tadabut/commit/ad819127dfebaca9b9d7ec1bbefd9f79441cb147))
* listen to events with table.on() ([#75](https://github.com/ayem1412/tadabut/issues/75)) ([5b20b64](https://github.com/ayem1412/tadabut/commit/5b20b64f27c15ebfbb82d061f499d32e85b4b09b))
* shared settings for many tables ([#74](https://github.com/ayem1412/tadabut/issues/74)) ([5a6ae2d](https://github.com/ayem1412/tadabut/commit/5a6ae2d9d42a06d7b3609d526647d70ac022e9f2))


### Documentation

* ready for 1.0 ([#76](https://github.com/ayem1412/tadabut/issues/76)) ([41c9d31](https://github.com/ayem1412/tadabut/commit/41c9d319c5fd1c4fefbbf0708740dbfbfa980492))

## [0.8.0](https://github.com/ayem1412/tadabut/compare/v0.7.0...v0.8.0) (2026-11-19)


### Features

* a new row that's always open ([#70](https://github.com/ayem1412/tadabut/issues/70)) ([4ef7550](https://github.com/ayem1412/tadabut/commit/4ef7550b0df37d4878a60c8f908f384c0b4d21e5))
* elements in cells, built safely with html helper ([#71](https://github.com/ayem1412/tadabut/issues/71)) ([9cff5fc](https://github.com/ayem1412/tadabut/commit/9cff5fcd93f293a920b8332b81f009a6b80ddf65))
* highlight the current row ([#67](https://github.com/ayem1412/tadabut/issues/67)) ([0c41165](https://github.com/ayem1412/tadabut/commit/0c4116517f93f6dfa6aa5eca2ca5d7e475895f4a))
* totals of the ticked rows only ([#64](https://github.com/ayem1412/tadabut/issues/64)) ([f5554c4](https://github.com/ayem1412/tadabut/commit/f5554c4fe6c5314a3cc6ab38966acb4f8b7b44cd))
* turn editing on and off ([#68](https://github.com/ayem1412/tadabut/issues/68)) ([388ea2e](https://github.com/ayem1412/tadabut/commit/388ea2e633c195bbdc87ad9e5911af6d30e296d3))

## [0.7.0](https://github.com/ayem1412/tadabut/compare/v0.6.0...v0.7.0) (2026-11-17)


### Features

* detail rows that open under a row ([#56](https://github.com/ayem1412/tadabut/issues/56)) ([b23453d](https://github.com/ayem1412/tadabut/commit/b23453d410871ab175635bcde076607dff802dea))
* read and change rows from code ([#62](https://github.com/ayem1412/tadabut/issues/62)) ([4443e6e](https://github.com/ayem1412/tadabut/commit/4443e6e51549ed929246c08a016b1d7dd709384a))
* read-only inputs ([#60](https://github.com/ayem1412/tadabut/issues/60)) ([7154e23](https://github.com/ayem1412/tadabut/commit/7154e239028c6a5bc7a56bed3d01657b76997599))
* time and date-time inputs ([#61](https://github.com/ayem1412/tadabut/issues/61)) ([5a8ebc7](https://github.com/ayem1412/tadabut/commit/5a8ebc70c440dafa7919bf33209893c017dbfd89))

## [0.6.0](https://github.com/ayem1412/tadabut/compare/v0.5.0...v0.6.0) (2026-11-10)

### Features

- a checkbox column to select rows ([#50](https://github.com/ayem1412/tadabut/issues/50)) ([f14a383](https://github.com/ayem1412/tadabut/commit/f14a3838321890f63b103df2700e38851f85edbd))
- dates in any format, like dd/mm/yyyy ([#54](https://github.com/ayem1412/tadabut/issues/54)) ([b0df3ec](https://github.com/ayem1412/tadabut/commit/b0df3ec3b2521436ceb0dec631b012902940e013))
- more events and double click to edit ([#52](https://github.com/ayem1412/tadabut/issues/52)) ([8294bbf](https://github.com/ayem1412/tadabut/commit/8294bbfa03c70240a7549e52ffef9ff88cd640ed))

## [0.5.0](https://github.com/ayem1412/tadabut/compare/v0.4.0...v0.5.0) (2026-11-07)

### Features

- checkboxes with your own values, like 'O' and 'N' ([#43](https://github.com/ayem1412/tadabut/issues/43)) ([28486c6](https://github.com/ayem1412/tadabut/commit/28486c6197be6e730f5db85ac8d19bd6905e27c8))
- money inputs, formatted while typing ([#45](https://github.com/ayem1412/tadabut/issues/45)) ([2e92489](https://github.com/ayem1412/tadabut/commit/2e9248993c3ed7284e8e11a625b772f2b383801d))
- totals in the footer ([#46](https://github.com/ayem1412/tadabut/issues/46)) ([90e4d62](https://github.com/ayem1412/tadabut/commit/90e4d621331d0cb27b88c5a55e73deb89812beca))

### Bug Fixes

- show an empty cell for a missing field, not a DataTables alert ([#48](https://github.com/ayem1412/tadabut/issues/48)) ([dcce134](https://github.com/ayem1412/tadabut/commit/dcce134707819047e9d08086bdfc3406b3d412e3))

## [0.4.0](https://github.com/ayem1412/tadabut/compare/v0.3.0...v0.4.0) (2026-11-06)

### Features

- add new rows with add() and onAdd ([#42](https://github.com/ayem1412/tadabut/issues/42)) ([1a17e5e](https://github.com/ayem1412/tadabut/commit/1a17e5e2627ce45d61cd78a1c8cfe6dac4691b09))
- delete rows, with a question first ([#40](https://github.com/ayem1412/tadabut/issues/40)) ([97ad092](https://github.com/ayem1412/tadabut/commit/97ad092299eb02110e19920d5f1162e5389745d3))

## [0.3.0](https://github.com/ayem1412/tadabut/compare/v0.2.0...v0.3.0) (2026-11-04)

### Features

- pass DataTables settings and column options through ([#36](https://github.com/ayem1412/tadabut/issues/36)) ([43da37e](https://github.com/ayem1412/tadabut/commit/43da37ebf23d7f7681b392f55de6b6ef2dcac4a9))
- translate Tadabut's texts, with French built in ([#39](https://github.com/ayem1412/tadabut/issues/39)) ([22c2bab](https://github.com/ayem1412/tadabut/commit/22c2bab3fe4c6d6e78cfeed7c4f60ebab5f70ca8))

## [0.2.0](https://github.com/ayem1412/tadabut/compare/v0.1.0...v0.2.0) (2026-11-03)

### Features

- add classNames for the table and buttons ([#31](https://github.com/ayem1412/tadabut/issues/31)) ([46cdc90](https://github.com/ayem1412/tadabut/commit/46cdc9024442762fdd0b6ed27ee6cf274e9b4a19))

## 0.1.0 (2026-11-02)

First release. Edit rows in DataTables, with typed columns, text/number/date/checkbox/select inputs, custom editors, validation, async saving, chained selects, labels in cells, and a React adapter.
